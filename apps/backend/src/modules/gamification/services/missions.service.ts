import { Injectable, Logger } from '@nestjs/common';
import { Mission, MissionPeriod } from '@prisma/client';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { PointsService } from './points.service';
import {
  addDays,
  bogotaDayStartInstant,
  getBogotaDay,
  getBogotaWeekStart,
  toDayKey,
} from '../utils/bogota-time';
import { pickDailyMissions } from '../utils/mission-selection';

export const DAILY_MISSIONS_PER_USER = 3;

export interface CompletedMission {
  mission: { id: string; title: string };
  bonus: number;
  period: MissionPeriod;
}

export interface MissionView {
  id: string;
  code: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardPoints: number;
  completed: boolean;
}

export interface MissionsResponse {
  daily: MissionView[];
  weekly: MissionView[];
  resetsAt: { daily: string; weekly: string };
}

@Injectable()
export class MissionsService {
  private readonly logger = new Logger(MissionsService.name);

  constructor(
    private prisma: PrismaService,
    private pointsService: PointsService
  ) {}

  /**
   * Misiones asignadas al usuario para el periodo actual:
   * 3 diarias (selección determinista) y todas las semanales activas.
   */
  async getAssignedMissions(
    userId: string,
    campaignId: string | null | undefined,
    now: Date = new Date()
  ) {
    const today = getBogotaDay(now);
    const weekStart = getBogotaWeekStart(today);

    const missions = await this.prisma.mission.findMany({
      where: {
        active: true,
        OR: [{ campaignId: null }, ...(campaignId ? [{ campaignId }] : [])],
      },
      orderBy: { code: 'asc' },
    });

    const daily = pickDailyMissions(
      userId,
      toDayKey(today),
      missions.filter((m) => m.period === MissionPeriod.DAILY),
      DAILY_MISSIONS_PER_USER
    );
    const weekly = missions.filter((m) => m.period === MissionPeriod.WEEKLY);

    return { daily, weekly, today, weekStart };
  }

  /**
   * Avanza el progreso de las misiones asignadas que coinciden con la actividad.
   * Otorga el bono al completarlas (sin disparar de nuevo la progresión).
   */
  async recordActivity(
    userId: string,
    campaignId: string | null | undefined,
    activityTypeCode?: string,
    now: Date = new Date()
  ): Promise<CompletedMission[]> {
    const { daily, weekly, today, weekStart } = await this.getAssignedMissions(
      userId,
      campaignId,
      now
    );

    const targets: Array<{ mission: Mission; periodStart: Date }> = [
      ...daily.map((mission) => ({ mission, periodStart: today })),
      ...weekly.map((mission) => ({ mission, periodStart: weekStart })),
    ].filter(
      ({ mission }) =>
        mission.activityTypeCode === null || mission.activityTypeCode === activityTypeCode
    );

    const completed: CompletedMission[] = [];

    for (const { mission, periodStart } of targets) {
      try {
        const userMission = await this.prisma.userMission.upsert({
          where: {
            userId_missionId_periodStart: { userId, missionId: mission.id, periodStart },
          },
          create: { userId, missionId: mission.id, periodStart, progress: 1 },
          update: { progress: { increment: 1 } },
        });

        if (userMission.completedAt || userMission.progress < mission.targetCount) {
          continue;
        }

        // updateMany condicionado evita otorgar el bono dos veces en concurrencia
        const marked = await this.prisma.userMission.updateMany({
          where: { id: userMission.id, completedAt: null },
          data: { completedAt: new Date() },
        });

        if (marked.count !== 1) continue;

        if (mission.rewardPoints > 0) {
          await this.pointsService.awardPoints(
            userId,
            mission.rewardPoints,
            'MISSION_BONUS',
            `Misión completada: ${mission.title}`,
            undefined,
            { missionId: mission.id, missionCode: mission.code }
          );
        }

        completed.push({
          mission: { id: mission.id, title: mission.title },
          bonus: mission.rewardPoints,
          period: mission.period,
        });
      } catch (error: any) {
        this.logger.error(
          `Error avanzando la misión ${mission.code} del usuario ${userId}: ${error?.message}`
        );
      }
    }

    return completed;
  }

  /**
   * Vista de misiones del usuario con su progreso actual.
   */
  async getUserMissions(
    userId: string,
    campaignId: string | null | undefined,
    now: Date = new Date()
  ): Promise<MissionsResponse> {
    const { daily, weekly, today, weekStart } = await this.getAssignedMissions(
      userId,
      campaignId,
      now
    );

    const rows = await this.prisma.userMission.findMany({
      where: {
        userId,
        OR: [
          { periodStart: today, missionId: { in: daily.map((m) => m.id) } },
          { periodStart: weekStart, missionId: { in: weekly.map((m) => m.id) } },
        ],
      },
    });

    const toView = (mission: Mission, periodStart: Date): MissionView => {
      const row = rows.find(
        (r) => r.missionId === mission.id && r.periodStart.getTime() === periodStart.getTime()
      );
      return {
        id: mission.id,
        code: mission.code,
        title: mission.title,
        description: mission.description,
        target: mission.targetCount,
        progress: Math.min(row?.progress ?? 0, mission.targetCount),
        rewardPoints: mission.rewardPoints,
        completed: !!row?.completedAt,
      };
    };

    return {
      daily: daily.map((m) => toView(m, today)),
      weekly: weekly.map((m) => toView(m, weekStart)),
      resetsAt: {
        daily: bogotaDayStartInstant(addDays(today, 1)).toISOString(),
        weekly: bogotaDayStartInstant(addDays(weekStart, 7)).toISOString(),
      },
    };
  }
}
