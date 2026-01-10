import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { PointsTransactionType } from '@prisma/client';

@Injectable()
export class PointsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Otorgar puntos a un usuario
   */
  async awardPoints(
    userId: string,
    amount: number,
    type: PointsTransactionType,
    description: string,
    activityId?: string,
    metadata?: Record<string, any>,
  ) {
    // Obtener balance actual
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { points: true },
    });

    const currentBalance = user?.points || 0;
    const newBalance = currentBalance + amount;

    // Crear transacción de puntos y actualizar usuario
    const [transaction] = await this.prisma.$transaction([
      this.prisma.pointsTransaction.create({
        data: {
          userId,
          amount,
          balance: newBalance,
          type,
          description,
          activityId,
          metadata,
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { points: newBalance },
      }),
    ]);

    return {
      transaction,
      previousBalance: currentBalance,
      newBalance,
      pointsAwarded: amount,
    };
  }

  /**
   * Deducir puntos de un usuario
   */
  async deductPoints(
    userId: string,
    amount: number,
    type: PointsTransactionType,
    description: string,
    metadata?: Record<string, any>,
  ) {
    // Obtener balance actual
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { points: true },
    });

    const currentBalance = user?.points || 0;
    const newBalance = Math.max(0, currentBalance - amount); // No permitir saldo negativo

    // Crear transacción y actualizar usuario
    const [transaction] = await this.prisma.$transaction([
      this.prisma.pointsTransaction.create({
        data: {
          userId,
          amount: -amount,
          balance: newBalance,
          type,
          description,
          metadata,
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { points: newBalance },
      }),
    ]);

    return {
      transaction,
      previousBalance: currentBalance,
      newBalance,
      pointsDeducted: amount,
    };
  }

  /**
   * Obtener historial de transacciones de un usuario
   */
  async getTransactionHistory(userId: string, limit: number = 50, offset: number = 0) {
    const [transactions, total] = await Promise.all([
      this.prisma.pointsTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          activity: {
            select: {
              id: true,
              title: true,
              activityType: {
                select: {
                  name: true,
                  icon: true,
                  color: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.pointsTransaction.count({ where: { userId } }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        limit,
        offset,
      },
    };
  }

  /**
   * Obtener estadísticas de puntos de un usuario
   */
  async getUserPointsStats(userId: string) {
    const [user, totalEarned, totalSpent] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          points: true,
          totalActivities: true,
          currentRank: {
            select: {
              id: true,
              name: true,
              code: true,
              minPoints: true,
              maxPoints: true,
              color: true,
              icon: true,
            },
          },
        },
      }),
      this.prisma.pointsTransaction.aggregate({
        where: { userId, amount: { gt: 0 } },
        _sum: { amount: true },
      }),
      this.prisma.pointsTransaction.aggregate({
        where: { userId, amount: { lt: 0 } },
        _sum: { amount: true },
      }),
    ]);

    return {
      currentBalance: user?.points || 0,
      totalEarned: totalEarned._sum.amount || 0,
      totalSpent: Math.abs(totalSpent._sum.amount || 0),
      totalActivities: user?.totalActivities || 0,
      currentRank: user?.currentRank,
    };
  }

  /**
   * Obtener leaderboard de puntos
   */
  async getLeaderboard(limit: number = 10, territoryId?: string) {
    const where: any = {
      status: 'ACTIVE',
    };

    if (territoryId) {
      where.territories = {
        some: { territoryId },
      };
    }

    const topUsers = await this.prisma.user.findMany({
      where,
      orderBy: { points: 'desc' },
      take: limit,
      select: {
        id: true,
        fullName: true,
        role: true,
        points: true,
        totalActivities: true,
        currentRank: {
          select: {
            name: true,
            code: true,
            color: true,
            icon: true,
          },
        },
        badges: {
          select: {
            badge: {
              select: {
                name: true,
                icon: true,
                color: true,
              },
            },
          },
          take: 3, // Solo mostrar top 3 badges
        },
      },
    });

    return topUsers.map((user, index) => ({
      position: index + 1,
      ...user,
    }));
  }

  /**
   * Obtener posición de un usuario en el leaderboard
   */
  async getUserRanking(userId: string, territoryId?: string) {
    const where: any = {
      status: 'ACTIVE',
    };

    if (territoryId) {
      where.territories = {
        some: { territoryId },
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { points: true },
    });

    if (!user) {
      return null;
    }

    // Contar cuántos usuarios tienen más puntos
    const usersAbove = await this.prisma.user.count({
      where: {
        ...where,
        points: { gt: user.points },
      },
    });

    const totalUsers = await this.prisma.user.count({ where });

    return {
      position: usersAbove + 1,
      totalUsers,
      percentile: ((totalUsers - usersAbove) / totalUsers) * 100,
    };
  }
}
