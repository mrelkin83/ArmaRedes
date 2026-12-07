import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { PointsService } from './points.service';
import { Rank } from '@prisma/client';

export type UpdateUserRankResult =
  | { rankChanged: true; previousRank: Rank | null; newRank: Rank; isPromotion: boolean }
  | { rankChanged: false; currentRank: Rank };

@Injectable()
export class RanksService {
  constructor(
    private prisma: PrismaService,
    private pointsService: PointsService
  ) {}

  /**
   * Obtener todos los rangos activos
   */
  async getAllRanks() {
    return this.prisma.rank.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
  }

  /**
   * Obtener rango por ID
   */
  async getRankById(rankId: string) {
    return this.prisma.rank.findUnique({
      where: { id: rankId },
    });
  }

  /**
   * Calcular el rango correspondiente para una cantidad de puntos
   */
  async calculateRankForPoints(points: number) {
    const ranks = await this.getAllRanks();

    // Buscar el rango apropiado
    for (const rank of ranks) {
      if (points >= rank.minPoints && (rank.maxPoints === null || points <= rank.maxPoints)) {
        return rank;
      }
    }

    // Si no se encuentra, devolver el primer rango
    return ranks[0] || null;
  }

  /**
   * Actualizar el rango de un usuario basado en sus puntos
   */
  async updateUserRank(userId: string): Promise<UpdateUserRankResult> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        points: true,
        currentRankId: true,
        currentRank: true,
      },
    });

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Calcular nuevo rango
    const newRank = await this.calculateRankForPoints(user.points);

    if (!newRank) {
      throw new Error('No se pudo determinar el rango');
    }

    // Si el rango cambió, actualizar
    if (user.currentRankId !== newRank.id) {
      const previousRank = user.currentRank;

      await this.prisma.user.update({
        where: { id: userId },
        data: { currentRankId: newRank.id },
      });

      // Si subió de rango, otorgar bonus de puntos
      if (previousRank && newRank.order > previousRank.order) {
        const bonusPoints = newRank.order * 10; // 10 puntos por cada nivel de rango
        await this.pointsService.awardPoints(
          userId,
          bonusPoints,
          'RANK_BONUS',
          `Bonus por alcanzar el rango ${newRank.name}`,
          undefined,
          {
            previousRank: previousRank.name,
            newRank: newRank.name,
          }
        );
      }

      return {
        rankChanged: true as const,
        previousRank,
        newRank,
        isPromotion: previousRank ? newRank.order > previousRank.order : true,
      };
    }

    return {
      rankChanged: false as const,
      currentRank: newRank,
    };
  }

  /**
   * Obtener progreso hacia el siguiente rango
   */
  async getRankProgress(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        points: true,
        currentRank: true,
      },
    });

    if (!user || !user.currentRank) {
      return null;
    }

    const currentRank = user.currentRank;
    const currentPoints = user.points;

    // Si es el rango máximo
    if (currentRank.maxPoints === null) {
      return {
        currentRank,
        nextRank: null,
        currentPoints,
        pointsToNextRank: 0,
        progress: 100,
        isMaxRank: true,
      };
    }

    // Obtener siguiente rango
    const nextRank = await this.prisma.rank.findFirst({
      where: {
        isActive: true,
        order: currentRank.order + 1,
      },
    });

    if (!nextRank) {
      return {
        currentRank,
        nextRank: null,
        currentPoints,
        pointsToNextRank: 0,
        progress: 100,
        isMaxRank: true,
      };
    }

    const pointsInCurrentRank = currentPoints - currentRank.minPoints;
    const pointsNeededForNextRank = nextRank.minPoints - currentRank.minPoints;
    const progress = (pointsInCurrentRank / pointsNeededForNextRank) * 100;

    return {
      currentRank,
      nextRank,
      currentPoints,
      pointsToNextRank: nextRank.minPoints - currentPoints,
      progress: Math.min(progress, 100),
      isMaxRank: false,
    };
  }

  /**
   * Obtener usuarios por rango
   */
  async getUsersByRank(rankId: string, limit: number = 10) {
    return this.prisma.user.findMany({
      where: {
        currentRankId: rankId,
        status: 'ACTIVE',
      },
      orderBy: { points: 'desc' },
      take: limit,
      select: {
        id: true,
        fullName: true,
        points: true,
        totalActivities: true,
        role: true,
      },
    });
  }

  /**
   * Obtener distribución de usuarios por rango
   */
  async getRankDistribution() {
    const ranks = await this.getAllRanks();

    const distribution = await Promise.all(
      ranks.map(async (rank) => {
        const count = await this.prisma.user.count({
          where: {
            currentRankId: rank.id,
            status: 'ACTIVE',
          },
        });

        return {
          rank,
          userCount: count,
        };
      })
    );

    const totalUsers = distribution.reduce((sum, item) => sum + item.userCount, 0);

    return distribution.map((item) => ({
      ...item,
      percentage: totalUsers > 0 ? (item.userCount / totalUsers) * 100 : 0,
    }));
  }
}
