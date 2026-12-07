import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { NotificationsGateway } from '../../notifications/notifications.gateway';
import { RanksService } from './ranks.service';
import { BadgesService } from './badges.service';
import { FeedService } from '../../social/feed.service';
import { MissionsService } from './missions.service';
import { computeStreak } from '../utils/streak';
import { getBogotaDay } from '../utils/bogota-time';
import { ProgressResponseDto, RankSummaryDto } from '../dto/progress-response.dto';

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export interface PointsAwardedInfo {
  amount: number;
  activityId?: string;
  activityTypeCode?: string;
}

/**
 * Orquesta lo que ocurre tras otorgar puntos: racha, misiones, rango e insignias,
 * y avisa al usuario por WebSocket. Nunca lanza: un fallo aquí no debe romper
 * el registro de la actividad.
 */
@Injectable()
export class ProgressionService {
  private readonly logger = new Logger(ProgressionService.name);

  constructor(
    private prisma: PrismaService,
    private ranksService: RanksService,
    private badgesService: BadgesService,
    private missionsService: MissionsService,
    private gateway: NotificationsGateway,
    private feedService: FeedService
  ) {}

  async onPointsAwarded(
    userId: string,
    campaignId: string | null | undefined,
    info: PointsAwardedInfo
  ): Promise<void> {
    await this.safe('puntos', userId, async () => {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { points: true },
      });
      this.gateway.emitToUser(userId, 'gamification:points', {
        amount: info.amount,
        total: user?.points ?? 0,
      });
    });

    await this.safe('racha', userId, () => this.updateStreak(userId, campaignId));

    await this.safe('misiones', userId, async () => {
      const completed = await this.missionsService.recordActivity(
        userId,
        campaignId,
        info.activityTypeCode
      );
      for (const item of completed) {
        this.gateway.emitToUser(userId, 'gamification:mission-complete', {
          mission: item.mission,
          bonus: item.bonus,
        });
        // Solo las semanales llegan al feed: las diarias lo saturarían
        if (item.period === 'WEEKLY') {
          await this.feedService.publish(campaignId, userId, 'MISSION_COMPLETED', {
            missionTitle: item.mission.title,
          });
        }
      }
    });

    await this.safe('rango', userId, async () => {
      const result = await this.ranksService.updateUserRank(userId);
      if (result.rankChanged && result.isPromotion) {
        const { id, name, color, minPoints } = result.newRank;
        this.gateway.emitToUser(userId, 'gamification:rank-up', {
          rank: { id, name, color, minPoints },
          previousRank: result.previousRank
            ? {
                id: result.previousRank.id,
                name: result.previousRank.name,
                color: result.previousRank.color,
                minPoints: result.previousRank.minPoints,
              }
            : null,
        });
        await this.feedService.publish(campaignId, userId, 'RANK_UP', {
          rankName: name,
          rankColor: color,
        });
      }
    });

    await this.safe('insignias', userId, async () => {
      const newBadges = await this.badgesService.checkAndAwardBadges(userId);
      for (const userBadge of newBadges) {
        const { id, code, name, description, icon } = userBadge.badge;
        this.gateway.emitToUser(userId, 'gamification:badge', {
          badge: { id, code, name, description, icon: icon ?? undefined },
        });
        await this.feedService.publish(campaignId, userId, 'BADGE_EARNED', {
          badgeName: name,
          icon: icon ?? null,
        });
      }
    });
  }

  /**
   * Resumen de progreso del usuario: puntos, rango actual/siguiente y racha.
   */
  async getProgress(userId: string): Promise<ProgressResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        points: true,
        currentRank: true,
        currentStreak: true,
        longestStreak: true,
        streakFreezes: true,
        lastStreakDate: true,
      },
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const ranks = await this.ranksService.getAllRanks();
    const rank = user.currentRank ?? (await this.ranksService.calculateRankForPoints(user.points));
    const nextRank = rank
      ? (ranks.filter((r) => r.order > rank.order).sort((a, b) => a.order - b.order)[0] ?? null)
      : null;

    const summary = (r: { id: string; name: string; color: string; minPoints: number }) =>
      ({ id: r.id, name: r.name, color: r.color, minPoints: r.minPoints }) as RankSummaryDto;

    let pointsToNext = 0;
    let progressPct = 100;
    if (rank && nextRank) {
      const span = nextRank.minPoints - rank.minPoints;
      pointsToNext = Math.max(0, nextRank.minPoints - user.points);
      progressPct =
        span > 0 ? Math.min(100, Math.max(0, ((user.points - rank.minPoints) / span) * 100)) : 100;
    }

    const today = getBogotaDay();
    return {
      points: user.points,
      rank: rank ? summary(rank) : null,
      nextRank: nextRank ? summary(nextRank) : null,
      pointsToNext,
      progressPct: Math.round(progressPct * 10) / 10,
      streak: {
        current: user.currentStreak,
        longest: user.longestStreak,
        freezes: user.streakFreezes,
        activeToday: !!user.lastStreakDate && user.lastStreakDate.getTime() === today.getTime(),
      },
    };
  }

  private async updateStreak(userId: string, campaignId?: string | null): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        currentStreak: true,
        longestStreak: true,
        lastStreakDate: true,
        streakFreezes: true,
      },
    });
    if (!user) return;

    const result = computeStreak({
      current: user.currentStreak,
      lastStreakDate: user.lastStreakDate,
      freezes: user.streakFreezes,
      today: getBogotaDay(),
    });

    if (!result.changed) return;

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        currentStreak: result.current,
        longestStreak: Math.max(user.longestStreak, result.current),
        streakFreezes: result.freezes,
        lastStreakDate: getBogotaDay(),
      },
    });

    this.gateway.emitToUser(userId, 'gamification:streak', {
      current: result.current,
      usedFreeze: result.usedFreeze,
    });

    if (STREAK_MILESTONES.includes(result.current)) {
      await this.feedService.publish(campaignId, userId, 'STREAK_MILESTONE', {
        days: result.current,
      });
    }
  }

  private async safe(step: string, userId: string, fn: () => Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (error: any) {
      this.logger.error(`Error en progresión (${step}) del usuario ${userId}: ${error?.message}`);
    }
  }
}
