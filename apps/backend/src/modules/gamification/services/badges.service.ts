import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';

interface BadgeRequirement {
  type: string;
  count: number;
}

@Injectable()
export class BadgesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Obtener todas las insignias activas
   */
  async getAllBadges() {
    return this.prisma.badge.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Obtener insignias de un usuario
   */
  async getUserBadges(userId: string) {
    return this.prisma.userBadge.findMany({
      where: { userId },
      orderBy: { earnedAt: 'desc' },
      include: {
        badge: true,
      },
    });
  }

  /**
   * Verificar y otorgar insignias a un usuario
   */
  async checkAndAwardBadges(userId: string) {
    const allBadges = await this.getAllBadges();
    const userBadges = await this.getUserBadges(userId);
    const earnedBadgeIds = new Set(userBadges.map((ub) => ub.badgeId));

    const newBadges = [];

    for (const badge of allBadges) {
      // Skip si ya la tiene
      if (earnedBadgeIds.has(badge.id)) {
        continue;
      }

      // Verificar si cumple el requisito
      const meetsRequirement = await this.checkBadgeRequirement(
        userId,
        badge.requirement as unknown as BadgeRequirement,
      );

      if (meetsRequirement) {
        // Otorgar insignia
        const userBadge = await this.prisma.userBadge.create({
          data: {
            userId,
            badgeId: badge.id,
          },
          include: {
            badge: true,
          },
        });

        newBadges.push(userBadge);
      }
    }

    return newBadges;
  }

  /**
   * Verificar si un usuario cumple el requisito de una insignia
   */
  private async checkBadgeRequirement(
    userId: string,
    requirement: BadgeRequirement,
  ): Promise<boolean> {
    const { type, count } = requirement;

    switch (type) {
      case 'RECRUITS': {
        // Contar reclutas directos
        const recruitsCount = await this.prisma.user.count({
          where: {
            recruitedBy: userId,
            status: 'ACTIVE',
          },
        });
        return recruitsCount >= count;
      }

      case 'DOOR_KNOCK': {
        // Contar actividades de tipo DOOR_KNOCK aprobadas
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'DOOR_KNOCK' },
        });

        if (!activityType) return false;

        const activitiesCount = await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });

        return activitiesCount >= count;
      }

      case 'EVENT_ORGANIZED': {
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'EVENT_ORGANIZED' },
        });

        if (!activityType) return false;

        const activitiesCount = await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });

        return activitiesCount >= count;
      }

      case 'SOCIAL_POST': {
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'SOCIAL_POST' },
        });

        if (!activityType) return false;

        const activitiesCount = await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });

        return activitiesCount >= count;
      }

      case 'STREAK': {
        // Verificar racha actual
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { currentStreak: true },
        });

        return (user?.currentStreak || 0) >= count;
      }

      case 'FIRST_ACTIVITY': {
        const activitiesCount = await this.prisma.activity.count({
          where: {
            userId,
            status: 'APPROVED',
          },
        });

        return activitiesCount >= count;
      }

      case 'TOTAL_ACTIVITIES': {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { totalActivities: true },
        });

        return (user?.totalActivities || 0) >= count;
      }

      default:
        return false;
    }
  }

  /**
   * Obtener progreso hacia insignias no obtenidas
   */
  async getBadgeProgress(userId: string) {
    const allBadges = await this.getAllBadges();
    const userBadges = await this.getUserBadges(userId);
    const earnedBadgeIds = new Set(userBadges.map((ub) => ub.badgeId));

    const progress = [];

    for (const badge of allBadges) {
      if (earnedBadgeIds.has(badge.id)) {
        continue; // Skip earned badges
      }

      const requirement = badge.requirement as unknown as BadgeRequirement;
      const currentProgress = await this.getBadgeRequirementProgress(userId, requirement);

      progress.push({
        badge,
        currentProgress,
        targetProgress: requirement.count,
        percentage: Math.min((currentProgress / requirement.count) * 100, 100),
        requirement,
      });
    }

    // Ordenar por porcentaje de completitud descendente
    return progress.sort((a, b) => b.percentage - a.percentage);
  }

  /**
   * Obtener progreso actual de un requisito
   */
  private async getBadgeRequirementProgress(
    userId: string,
    requirement: BadgeRequirement,
  ): Promise<number> {
    const { type } = requirement;

    switch (type) {
      case 'RECRUITS': {
        return await this.prisma.user.count({
          where: {
            recruitedBy: userId,
            status: 'ACTIVE',
          },
        });
      }

      case 'DOOR_KNOCK': {
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'DOOR_KNOCK' },
        });

        if (!activityType) return 0;

        return await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });
      }

      case 'EVENT_ORGANIZED': {
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'EVENT_ORGANIZED' },
        });

        if (!activityType) return 0;

        return await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });
      }

      case 'SOCIAL_POST': {
        const activityType = await this.prisma.activityType.findUnique({
          where: { code: 'SOCIAL_POST' },
        });

        if (!activityType) return 0;

        return await this.prisma.activity.count({
          where: {
            userId,
            activityTypeId: activityType.id,
            status: 'APPROVED',
          },
        });
      }

      case 'STREAK': {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { currentStreak: true },
        });

        return user?.currentStreak || 0;
      }

      case 'TOTAL_ACTIVITIES': {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { totalActivities: true },
        });

        return user?.totalActivities || 0;
      }

      default:
        return 0;
    }
  }

  /**
   * Obtener estadísticas de insignias
   */
  async getBadgeStats() {
    const [totalBadges, totalAwarded, userCounts] = await Promise.all([
      this.prisma.badge.count({ where: { isActive: true } }),
      this.prisma.userBadge.count(),
      this.prisma.userBadge.groupBy({
        by: ['badgeId'],
        _count: true,
      }),
    ]);

    const badges = await this.getAllBadges();

    const badgeStats = badges.map((badge) => {
      const awarded = userCounts.find((uc) => uc.badgeId === badge.id);
      return {
        badge,
        timesAwarded: awarded?._count || 0,
      };
    });

    return {
      totalBadges,
      totalAwarded,
      badgeStats: badgeStats.sort((a, b) => b.timesAwarded - a.timesAwarded),
    };
  }
}
