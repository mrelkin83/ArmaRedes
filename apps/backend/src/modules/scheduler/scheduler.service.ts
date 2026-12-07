import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { EventRemindersService } from '../events/reminders.service';
import { GamificationService } from '../gamification/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private eventRemindersService: EventRemindersService,
    private gamificationService: GamificationService,
    private notificationsService: NotificationsService
  ) {}

  /**
   * Process event reminders every 5 minutes
   * Runs at: XX:00, XX:05, XX:10, XX:15, XX:20, XX:25, XX:30, XX:35, XX:40, XX:45, XX:50, XX:55
   */
  @Cron(CronExpression.EVERY_5_MINUTES, {
    name: 'process-event-reminders',
  })
  async processEventReminders() {
    this.logger.log('Starting event reminders processing...');

    try {
      const campaigns = await this.getActiveCampaigns();

      for (const campaign of campaigns) {
        try {
          const result = await this.eventRemindersService.processPendingReminders(campaign.id);

          if (result.processed > 0) {
            this.logger.log(`Campaign ${campaign.id}: Processed ${result.processed} reminders`);
          }
        } catch (error: any) {
          this.logger.error(
            `Failed to process reminders for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('Event reminders processing completed');
    } catch (error: any) {
      this.logger.error(`Event reminders cron failed: ${error?.message || 'Unknown error'}`);
    }
  }

  /**
   * Send witness notifications 24h before event
   * Runs every day at 9:00 AM
   */
  @Cron('0 9 * * *', {
    name: 'witness-24h-notifications',
  })
  async sendWitness24HourNotifications() {
    this.logger.log('Starting 24h witness notifications...');

    try {
      const campaigns = await this.getActiveCampaigns();

      for (const campaign of campaigns) {
        try {
          await this.sendWitnessNotifications(campaign.id, 24);
        } catch (error: any) {
          this.logger.error(
            `Failed to send 24h notifications for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('24h witness notifications completed');
    } catch (error: any) {
      this.logger.error(
        `24h witness notifications cron failed: ${error?.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Send witness notifications 1h before check-in
   * Runs every hour at XX:00
   */
  @Cron(CronExpression.EVERY_HOUR, {
    name: 'witness-1h-notifications',
  })
  async sendWitness1HourNotifications() {
    this.logger.log('Starting 1h witness notifications...');

    try {
      const campaigns = await this.getActiveCampaigns();

      for (const campaign of campaigns) {
        try {
          await this.sendWitnessNotifications(campaign.id, 1);
        } catch (error: any) {
          this.logger.error(
            `Failed to send 1h notifications for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('1h witness notifications completed');
    } catch (error: any) {
      this.logger.error(
        `1h witness notifications cron failed: ${error?.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Update leaderboards daily
   * Runs every day at 6:00 PM
   */
  @Cron('0 18 * * *', {
    name: 'update-daily-leaderboards',
  })
  async updateDailyLeaderboards() {
    this.logger.log('Starting daily leaderboard update...');

    try {
      const campaigns = await this.getActiveCampaigns();

      for (const campaign of campaigns) {
        try {
          await this.updateLeaderboard(campaign.id, 'daily');
        } catch (error: any) {
          this.logger.error(
            `Failed to update daily leaderboard for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('Daily leaderboard update completed');
    } catch (error: any) {
      this.logger.error(
        `Daily leaderboard update cron failed: ${error?.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Update weekly leaderboards
   * Runs every Monday at 9:00 AM
   */
  @Cron('0 9 * * 1', {
    name: 'update-weekly-leaderboards',
  })
  async updateWeeklyLeaderboards() {
    this.logger.log('Starting weekly leaderboard update...');

    try {
      const campaigns = await this.getActiveCampaigns();

      for (const campaign of campaigns) {
        try {
          await this.updateLeaderboard(campaign.id, 'weekly');
        } catch (error: any) {
          this.logger.error(
            `Failed to update weekly leaderboard for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('Weekly leaderboard update completed');
    } catch (error: any) {
      this.logger.error(
        `Weekly leaderboard update cron failed: ${error?.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Reponer los congeladores de racha de todos los usuarios
   * Runs every Monday at 00:05 (hora de Bogotá)
   */
  @Cron('5 0 * * 1', {
    name: 'reset-streak-freezes',
    timeZone: 'America/Bogota',
  })
  async resetStreakFreezes() {
    this.logger.log('Starting streak freezes reset...');

    try {
      // Los usuarios viven en un único schema: se actualizan todos de una vez
      const result = await this.prisma.user.updateMany({
        data: { streakFreezes: 1 },
      });

      this.logger.log(`Streak freezes reset completed (${result.count} users)`);
    } catch (error: any) {
      this.logger.error(`Streak freezes reset cron failed: ${error?.message || 'Unknown error'}`);
    }
  }

  /**
   * Clean old notifications
   * Runs every day at 2:00 AM
   */
  @Cron('0 2 * * *', {
    name: 'clean-old-notifications',
  })
  async cleanOldNotifications() {
    this.logger.log('Starting old notifications cleanup...');

    try {
      const campaigns = await this.getActiveCampaigns();
      const daysToKeep = 30; // Keep notifications for 30 days

      for (const campaign of campaigns) {
        try {
          const deleted = await this.deleteOldNotifications(campaign.id, daysToKeep);

          if (deleted > 0) {
            this.logger.log(`Campaign ${campaign.id}: Deleted ${deleted} old notifications`);
          }
        } catch (error: any) {
          this.logger.error(
            `Failed to clean notifications for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('Old notifications cleanup completed');
    } catch (error: any) {
      this.logger.error(
        `Old notifications cleanup cron failed: ${error?.message || 'Unknown error'}`
      );
    }
  }

  /**
   * Re-engagement notifications for inactive users
   * Runs every day at 10:00 AM
   */
  @Cron('0 10 * * *', {
    name: 'user-reengagement',
  })
  async sendReengagementNotifications() {
    this.logger.log('Starting user re-engagement notifications...');

    try {
      const campaigns = await this.getActiveCampaigns();
      const inactiveDays = 7; // Users inactive for 7+ days

      for (const campaign of campaigns) {
        try {
          await this.sendReengagementMessages(campaign.id, inactiveDays);
        } catch (error: any) {
          this.logger.error(
            `Failed to send re-engagement for campaign ${campaign.id}: ${error?.message || 'Unknown error'}`
          );
        }
      }

      this.logger.log('User re-engagement notifications completed');
    } catch (error: any) {
      this.logger.error(`User re-engagement cron failed: ${error?.message || 'Unknown error'}`);
    }
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Get all active campaigns
   */
  private async getActiveCampaigns() {
    return this.prisma.campaign.findMany({
      where: {
        status: 'ACTIVE',
      },
      select: {
        id: true,
        schemaName: true,
        name: true,
      },
    });
  }

  /**
   * Send witness notifications X hours before event
   */
  private async sendWitnessNotifications(campaignId: string, hoursBefore: number) {
    const schema = await this.getCampaignSchema(campaignId);

    const t = (name: string) => Prisma.raw(`"${schema}"."${name}"`);

    // Columnas reales del modelo: la asignación es `assignedAt`, la mesa es
    // `postId` y el acuse de notificación se guarda en `metadata`
    // (antes se consultaban `assignedDate`, `electoralPostId` y una columna
    // dinámica `notified{N}h` que no existen).
    const notifiedKey = `notified_${hoursBefore}h`;

    const witnesses = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        w."id",
        w."userId",
        w."assignedAt",
        w."type",
        ep."name" AS "postName",
        vc."name" AS "centerName",
        u."fullName",
        u."email",
        u."phone"
      FROM ${t('electoral_witnesses')} w
      LEFT JOIN ${t('electoral_posts')} ep ON w."postId" = ep."id"
      LEFT JOIN ${t('voting_centers')} vc ON w."votingCenterId" = vc."id"
      INNER JOIN ${t('users')} u ON w."userId" = u."id"
      WHERE w."status" IN ('CONFIRMED', 'CONFIRMADO')
        AND w."assignedAt" BETWEEN
              NOW() + (${hoursBefore - 1} || ' hours')::interval
          AND NOW() + (${hoursBefore} || ' hours')::interval
        AND COALESCE((w."metadata" -> ${notifiedKey})::boolean, false) = false
    `);

    this.logger.log(
      `Campaign ${campaignId}: Found ${witnesses.length} witnesses to notify (${hoursBefore}h before)`
    );

    for (const witness of witnesses) {
      try {
        const message = this.generateWitnessMessage(witness, hoursBefore);

        await this.notificationsService.create(campaignId, {
          userId: witness.userId,
          type: 'WITNESS_REMINDER' as any,
          title: `Recordatorio - Testigo Electoral`,
          message,
          channels: ['EMAIL', 'SMS', 'PUSH'] as any,
          data: {
            witnessId: witness.id,
            centerName: witness.centerName,
            postName: witness.postName,
            assignedDate: witness.assignedAt,
          },
        });

        // Mark as notified
        await this.prisma.$executeRaw(Prisma.sql`
          UPDATE ${t('electoral_witnesses')}
          SET "metadata" = COALESCE("metadata", '{}'::jsonb)
                || jsonb_build_object(${notifiedKey}, true),
              "updatedAt" = NOW()
          WHERE "id" = ${witness.id}
        `);

        this.logger.log(`Witness ${witness.id} notified successfully`);
      } catch (error: any) {
        this.logger.error(
          `Failed to notify witness ${witness.id}: ${error?.message || 'Unknown error'}`
        );
      }
    }
  }

  /**
   * Generate witness notification message
   */
  private generateWitnessMessage(witness: any, hoursBefore: number): string {
    const timeText =
      hoursBefore === 24 ? 'mañana' : `en ${hoursBefore} hora${hoursBefore > 1 ? 's' : ''}`;

    return `Hola ${witness.fullName}, recordatorio de tu asignación como testigo electoral ${timeText} en ${witness.centerName}, mesa ${witness.postName}. Por favor confirma tu asistencia.`;
  }

  /**
   * Update leaderboard (daily or weekly)
   */
  private async updateLeaderboard(campaignId: string, period: 'daily' | 'weekly') {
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
    const topUsers = (await this.prisma.$queryRawUnsafe(
      `
      SELECT
        u.id,
        u."fullName",
        COALESCE(SUM(pt.points), 0) as points
      FROM "${schema}"."users" u
      LEFT JOIN "${schema}"."points_transactions" pt
        ON u.id = pt."userId"
        AND pt."createdAt" >= $1
      WHERE u.status = 'ACTIVE'
      GROUP BY u.id, u."fullName"
      ORDER BY points DESC
      LIMIT 20
    `,
      startDate
    )) as any[];

    this.logger.log(
      `Campaign ${campaignId}: Updated ${period} leaderboard with ${topUsers.length} users`
    );

    // In a real implementation, you might store this in a cache (Redis)
    // or send notifications to top performers

    return topUsers;
  }

  /**
   * Delete old notifications
   */
  private async deleteOldNotifications(campaignId: string, daysToKeep: number): Promise<number> {
    const schema = await this.getCampaignSchema(campaignId);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    // Delete old read notifications
    const result = await this.prisma.$executeRawUnsafe(
      `
      DELETE FROM "${schema}"."notifications"
      WHERE "createdAt" < $1
        AND "readAt" IS NOT NULL
    `,
      cutoffDate
    );

    return (result as number) || 0;
  }

  /**
   * Send re-engagement messages to inactive users
   */
  private async sendReengagementMessages(campaignId: string, inactiveDays: number) {
    const schema = await this.getCampaignSchema(campaignId);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - inactiveDays);

    // Get inactive users (no activities in last X days)
    const inactiveUsers = (await this.prisma.$queryRawUnsafe(
      `
      SELECT
        u.id,
        u."fullName",
        u.email,
        MAX(a."completedAt") as "lastActivityDate"
      FROM "${schema}"."users" u
      LEFT JOIN "${schema}"."activities" a ON u.id = a."assignedTo" AND a.status = 'COMPLETED'
      WHERE u.status = 'ACTIVE'
        AND u.role != 'ADMIN'
      GROUP BY u.id, u."fullName", u.email
      HAVING MAX(a."completedAt") < $1 OR MAX(a."completedAt") IS NULL
      LIMIT 50
    `,
      cutoffDate
    )) as any[];

    this.logger.log(`Campaign ${campaignId}: Found ${inactiveUsers.length} inactive users`);

    for (const user of inactiveUsers) {
      try {
        const message = `¡Hola ${user.fullName}! Te extrañamos en la campaña. Tenemos nuevas actividades y eventos. ¡Vuelve y sigue sumando puntos!`;

        await this.notificationsService.create(campaignId, {
          userId: user.id,
          type: 'REENGAGEMENT' as any,
          title: 'Te extrañamos en la campaña',
          message,
          channels: ['EMAIL', 'PUSH'] as any,
          data: {
            inactiveDays,
            lastActivityDate: user.lastActivityDate,
          },
        });
      } catch (error: any) {
        this.logger.error(
          `Failed to send re-engagement to user ${user.id}: ${error?.message || 'Unknown error'}`
        );
      }
    }
  }

  /**
   * Get campaign schema name
   */
  private async getCampaignSchema(campaignId: string): Promise<string> {
    return this.tenantSchema.getSchemaName(campaignId);
  }
}
