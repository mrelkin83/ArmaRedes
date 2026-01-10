import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationChannel } from '../notifications/dto/create-notification.dto';

@Injectable()
export class GamificationService {
  private readonly logger = new Logger(GamificationService.name);

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  /**
   * Update leaderboard and notify top performers
   */
  async updateLeaderboard(campaignId: string, period: 'daily' | 'weekly' = 'daily') {
    const schema = await this.getCampaignSchema(campaignId);

    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);

    if (period === 'daily') {
      startDate.setDate(startDate.getDate() - 1);
    } else {
      startDate.setDate(startDate.getDate() - 7);
    }

    // Get top users by points in the period
    const topUsers = await this.prisma.$queryRawUnsafe(`
      SELECT
        u.id,
        u."fullName",
        u.role,
        u.points as "currentPoints",
        COALESCE(SUM(pt.amount), 0) as "earnedPoints"
      FROM "${schema}"."users" u
      LEFT JOIN "${schema}"."points_transactions" pt
        ON u.id = pt."userId"
        AND pt."createdAt" >= $1
        AND pt.amount > 0
      WHERE u.status = 'ACTIVE'
      GROUP BY u.id, u."fullName", u.role, u.points
      HAVING COALESCE(SUM(pt.amount), 0) > 0
      ORDER BY "earnedPoints" DESC
      LIMIT 20
    `, startDate) as any[];

    this.logger.log(
      `Campaign ${campaignId}: Updated ${period} leaderboard with ${topUsers.length} users`,
    );

    // You could store this in Redis cache for fast access
    // Or send notifications to top 3 performers
    if (topUsers.length >= 3) {
      await this.notifyTopPerformers(campaignId, topUsers.slice(0, 3), period);
    }

    return {
      period,
      topUsers,
      count: topUsers.length,
      updatedAt: new Date(),
    };
  }

  /**
   * Get leaderboard for a campaign
   */
  async getLeaderboard(
    campaignId: string,
    limit: number = 20,
    territoryId?: string,
    period: 'all' | 'daily' | 'weekly' | 'monthly' = 'all',
  ) {
    const schema = await this.getCampaignSchema(campaignId);

    // Calculate date filter if period is specified
    let dateFilter = '';
    if (period !== 'all') {
      const now = new Date();
      const startDate = new Date(now);

      switch (period) {
        case 'daily':
          startDate.setDate(startDate.getDate() - 1);
          break;
        case 'weekly':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'monthly':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
      }

      dateFilter = `AND pt."createdAt" >= '${startDate.toISOString()}'`;
    }

    // Territory filter
    let territoryJoin = '';
    let territoryFilter = '';
    if (territoryId) {
      territoryJoin = `INNER JOIN "${schema}"."user_territories" ut ON u.id = ut."userId"`;
      territoryFilter = `AND ut."territoryId" = '${territoryId}'`;
    }

    const query = `
      SELECT
        u.id,
        u."fullName",
        u.email,
        u.role,
        u.points as "totalPoints",
        COALESCE(SUM(CASE WHEN pt.amount > 0 ${dateFilter} THEN pt.amount ELSE 0 END), 0) as "periodPoints",
        u."totalActivities",
        r.name as "rankName",
        r.code as "rankCode",
        r.color as "rankColor",
        r.icon as "rankIcon"
      FROM "${schema}"."users" u
      ${territoryJoin}
      LEFT JOIN "${schema}"."points_transactions" pt ON u.id = pt."userId"
      LEFT JOIN "${schema}"."ranks" r ON u."rankId" = r.id
      WHERE u.status = 'ACTIVE'
        ${territoryFilter}
      GROUP BY u.id, u."fullName", u.email, u.role, u.points, u."totalActivities",
               r.name, r.code, r.color, r.icon
      ORDER BY ${period === 'all' ? 'u.points' : '"periodPoints"'} DESC
      LIMIT $1
    `;

    const topUsers = await this.prisma.$queryRawUnsafe(query, limit) as any[];

    return topUsers.map((user, index) => ({
      position: index + 1,
      ...user,
    }));
  }

  /**
   * Get user's ranking position
   */
  async getUserRanking(campaignId: string, userId: string, territoryId?: string) {
    const schema = await this.getCampaignSchema(campaignId);

    // Get user's points
    const users = await this.prisma.$queryRawUnsafe(`
      SELECT points FROM "${schema}"."users"
      WHERE id = $1
    `, userId) as any[];

    if (!users || users.length === 0) {
      return null;
    }

    const userPoints = users[0].points;

    // Territory filter
    let territoryJoin = '';
    let territoryFilter = '';
    if (territoryId) {
      territoryJoin = `INNER JOIN "${schema}"."user_territories" ut ON u."userId" = ut."userId"`;
      territoryFilter = `AND ut."territoryId" = '${territoryId}'`;
    }

    // Count users with more points
    const result = await this.prisma.$queryRawUnsafe(`
      SELECT
        COUNT(DISTINCT u.id) as "usersAbove",
        (SELECT COUNT(DISTINCT id) FROM "${schema}"."users" WHERE status = 'ACTIVE') as "totalUsers"
      FROM "${schema}"."users" u
      ${territoryJoin}
      WHERE u.status = 'ACTIVE'
        AND u.points > $1
        ${territoryFilter}
    `, userPoints) as any[];

    const { usersAbove, totalUsers } = result[0];

    return {
      position: parseInt(usersAbove) + 1,
      totalUsers: parseInt(totalUsers),
      percentile: ((totalUsers - usersAbove) / totalUsers) * 100,
      points: userPoints,
    };
  }

  /**
   * Calculate and update user ranks based on points
   */
  async updateUserRanks(campaignId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    // Get all ranks ordered by minPoints
    const ranks = await this.prisma.$queryRawUnsafe(`
      SELECT * FROM "${schema}"."ranks"
      ORDER BY "minPoints" ASC
    `) as any[];

    if (ranks.length === 0) {
      this.logger.warn(`Campaign ${campaignId}: No ranks configured`);
      return { updated: 0 };
    }

    // Get all active users
    const users = await this.prisma.$queryRawUnsafe(`
      SELECT id, points, "rankId" FROM "${schema}"."users"
      WHERE status = 'ACTIVE'
    `) as any[];

    let updated = 0;

    for (const user of users) {
      // Find appropriate rank for user's points
      let newRankId = ranks[0].id; // Default to first rank

      for (let i = ranks.length - 1; i >= 0; i--) {
        if (user.points >= ranks[i].minPoints) {
          newRankId = ranks[i].id;
          break;
        }
      }

      // Update if rank changed
      if (newRankId !== user.rankId) {
        await this.prisma.$executeRawUnsafe(`
          UPDATE "${schema}"."users"
          SET "rankId" = $1, "updatedAt" = NOW()
          WHERE id = $2
        `, newRankId, user.id);

        // Find the new rank details
        const newRank = ranks.find(r => r.id === newRankId);

        // Send rank up notification
        try {
          await this.notificationsService.create(campaignId, {
            userId: user.id,
            type: 'RANK_UP' as any,
            title: '📈 ¡Subiste de rango!',
            message: `¡Felicidades! Has alcanzado el rango ${newRank.name} con ${user.points} puntos.`,
            channels: [NotificationChannel.IN_APP],
            data: {
              oldRankId: user.rankId,
              newRankId,
              newRankName: newRank.name,
              newRankCode: newRank.code,
              points: user.points,
            },
          });
        } catch (error) {
          this.logger.error(
            `Error notifying rank up for user ${user.id}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }

        updated++;
      }
    }

    this.logger.log(`Campaign ${campaignId}: Updated ranks for ${updated} users`);

    return { updated };
  }

  /**
   * Notify top performers
   */
  private async notifyTopPerformers(
    campaignId: string,
    topUsers: any[],
    period: 'daily' | 'weekly',
  ) {
    const periodLabel = period === 'daily' ? 'del día' : 'de la semana';
    const medals = ['🥇', '🥈', '🥉'];

    for (let i = 0; i < topUsers.length && i < 3; i++) {
      const user = topUsers[i];
      const position = i + 1;
      const medal = medals[i];

      try {
        await this.notificationsService.create(campaignId, {
          userId: user.id,
          type: 'RANK_UP' as any,
          title: `${medal} ¡Top ${position} ${periodLabel}!`,
          message: `¡Felicidades! Eres el ${position}° lugar ${periodLabel} con ${user.earnedPoints} puntos ganados. ¡Sigue así!`,
          channels: [NotificationChannel.IN_APP],
          data: {
            period,
            position,
            earnedPoints: user.earnedPoints,
            currentPoints: user.currentPoints,
          },
        });

        this.logger.log(
          `Notified user ${user.id} (${user.fullName}) - Top ${position} ${periodLabel}`,
        );
      } catch (error) {
        this.logger.error(
          `Error notifying top performer ${user.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  /**
   * Get campaign schema name
   */
  private async getCampaignSchema(campaignId: string): Promise<string> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { schemaName: true },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    return campaign.schemaName;
  }
}
