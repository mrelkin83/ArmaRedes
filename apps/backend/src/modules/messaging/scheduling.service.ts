import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { MessagingService } from './messaging.service';
import { EventRemindersService } from '../events/reminders.service';

@Injectable()
export class SchedulingService {
  private readonly logger = new Logger(SchedulingService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private messagingService: MessagingService,
    private eventRemindersService: EventRemindersService,
  ) {}

  /**
   * Process event reminders every 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async processEventReminders() {
    this.logger.log('Processing event reminders...');

    try {
      // Get all campaigns
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true },
      });

      for (const campaign of campaigns) {
        try {
          const result = await this.eventRemindersService.processPendingReminders(campaign.id);
          this.logger.log(`Processed ${result.processed} reminders for campaign ${campaign.name}`);
        } catch (error: any) {
          this.logger.error(`Failed to process reminders for campaign ${campaign.id}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to process event reminders: ${error?.message}`);
    }
  }

  /**
   * Send daily activity summary every day at 6 PM
   */
  @Cron('0 18 * * *')
  async sendDailyActivitySummary() {
    this.logger.log('Sending daily activity summaries...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      for (const campaign of campaigns) {
        try {
          const schema = await this.tenantSchema.getSchemaName(campaign.id);

          // Usuarios con notificaciones de actividad habilitadas.
          // Antes se filtraba por users.preferences, columna inexistente.
          const users = await this.prisma.$queryRaw<any[]>(Prisma.sql`
            SELECT u."id", u."email", u."fullName"
            FROM ${Prisma.raw(`"${schema}"."users"`)} u
            LEFT JOIN ${Prisma.raw(`"${schema}"."notification_preferences"`)} p
              ON p."userId" = u."id"
            WHERE u."email" IS NOT NULL
              AND u."status" = 'ACTIVE'
              AND COALESCE(p."activities", true) = true
          `);

          for (const user of users) {
            // Get user's activity stats for today
            const stats = await this.getUserDailyStats(schema, user.id);

            if (stats.activitiesCompleted > 0 || stats.pointsEarned > 0) {
              await this.messagingService.sendNotification(
                campaign.id,
                user.id,
                'system',
                {
                  title: 'Resumen Diario',
                  body: `Hoy completaste ${stats.activitiesCompleted} actividades y ganaste ${stats.pointsEarned} puntos. ¡Sigue así!`,
                  data: stats,
                },
              );
            }
          }

          this.logger.log(`Sent daily summaries to ${users.length} users in campaign ${campaign.id}`);
        } catch (error: any) {
          this.logger.error(`Failed to send summaries for campaign ${campaign.id}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to send daily summaries: ${error?.message}`);
    }
  }

  /**
   * Clean up old notifications every day at 2 AM
   */
  @Cron('0 2 * * *')
  async cleanupOldNotifications() {
    this.logger.log('Cleaning up old notifications...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      for (const campaign of campaigns) {
        try {
          const schema = await this.tenantSchema.getSchemaName(campaign.id);

          // Delete notifications older than 90 days
          await this.prisma.$executeRaw(Prisma.sql`
            DELETE FROM ${Prisma.raw(`"${schema}"."notifications"`)}
            WHERE "createdAt" < NOW() - INTERVAL '90 days'
          `);

          this.logger.log(`Deleted old notifications for campaign ${campaign.id}`);
        } catch (error: any) {
          this.logger.error(`Failed to cleanup notifications for campaign ${campaign.id}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to cleanup notifications: ${error?.message}`);
    }
  }

  /**
   * Send weekly leaderboard updates every Monday at 9 AM
   */
  @Cron('0 9 * * 1')
  async sendWeeklyLeaderboard() {
    this.logger.log('Sending weekly leaderboard updates...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true },
      });

      for (const campaign of campaigns) {
        try {
          const schema = await this.tenantSchema.getSchemaName(campaign.id);

          // Los puntos viven en users.points; no existe tabla user_points.
          const topUsers = await this.prisma.$queryRaw<any[]>(Prisma.sql`
            SELECT u."fullName", u."points", r."name" AS "rank"
            FROM ${Prisma.raw(`"${schema}"."users"`)} u
            LEFT JOIN ${Prisma.raw(`"${schema}"."ranks"`)} r
              ON r."id" = u."currentRankId"
            WHERE u."status" = 'ACTIVE'
            ORDER BY u."points" DESC
            LIMIT 10
          `);

          // Get all users who want leaderboard updates
          const users = await this.prisma.$queryRaw<any[]>(Prisma.sql`
            SELECT u."id", u."email", u."fullName"
            FROM ${Prisma.raw(`"${schema}"."users"`)} u
            LEFT JOIN ${Prisma.raw(`"${schema}"."notification_preferences"`)} p
              ON p."userId" = u."id"
            WHERE u."email" IS NOT NULL
              AND u."status" = 'ACTIVE'
              AND COALESCE(p."gamification", true) = true
          `);

          const leaderboardText = topUsers
            .map((u, i) => `${i + 1}. ${u.fullName} - ${u.points} puntos`)
            .join('\n');

          for (const user of users) {
            await this.messagingService.sendNotification(
              campaign.id,
              user.id,
              'gamification',
              {
                title: 'Leaderboard Semanal',
                body: `🏆 Top 10 de ${campaign.name}:\n\n${leaderboardText}`,
              },
            );
          }

          this.logger.log(`Sent leaderboard updates to ${users.length} users in campaign ${campaign.id}`);
        } catch (error: any) {
          this.logger.error(`Failed to send leaderboard for campaign ${campaign.id}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to send weekly leaderboards: ${error?.message}`);
    }
  }

  /**
   * Check for inactive users and send re-engagement messages
   * Runs every day at 10 AM
   */
  @Cron('0 10 * * *')
  async sendReengagementMessages() {
    this.logger.log('Sending re-engagement messages...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      for (const campaign of campaigns) {
        try {
          const schema = await this.tenantSchema.getSchemaName(campaign.id);

          // La columna de última actividad es lastActiveAt (no lastLoginAt).
          const inactiveUsers = await this.prisma.$queryRaw<any[]>(Prisma.sql`
            SELECT u."id", u."email", u."fullName", u."lastActiveAt"
            FROM ${Prisma.raw(`"${schema}"."users"`)} u
            WHERE u."lastActiveAt" < NOW() - INTERVAL '7 days'
              AND u."lastActiveAt" > NOW() - INTERVAL '14 days'
              AND u."email" IS NOT NULL
              AND u."status" = 'ACTIVE'
          `);

          for (const user of inactiveUsers) {
            await this.messagingService.sendNotification(
              campaign.id,
              user.id,
              'system',
              {
                title: '¡Te extrañamos!',
                body: `Hace ${this.getDaysSince(user.lastActiveAt)} días que no te vemos. Hay nuevas actividades esperándote. ¡Vuelve y sigue sumando puntos!`,
              },
            );
          }

          this.logger.log(`Sent re-engagement messages to ${inactiveUsers.length} users in campaign ${campaign.id}`);
        } catch (error: any) {
          this.logger.error(`Failed to send re-engagement for campaign ${campaign.id}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to send re-engagement messages: ${error?.message}`);
    }
  }

  /**
   * Get user's daily stats
   */
  private async getUserDailyStats(schema: string, userId: string): Promise<any> {
    try {
      const result = await this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          COUNT(*) AS "activitiesCompleted",
          COALESCE(SUM("points"), 0) AS "pointsEarned"
        FROM ${Prisma.raw(`"${schema}"."activities"`)}
        WHERE "userId" = ${userId}
          AND "status" = 'APPROVED'
          AND DATE("createdAt") = CURRENT_DATE
      `);

      const row = result[0];

      // COUNT/SUM llegan como BigInt y romperían la serialización JSON.
      return {
        activitiesCompleted: Number(row?.activitiesCompleted ?? 0),
        pointsEarned: Number(row?.pointsEarned ?? 0),
      };
    } catch (error: any) {
      this.logger.error(`Failed to get daily stats: ${error?.message}`);
      return { activitiesCompleted: 0, pointsEarned: 0 };
    }
  }

  /**
   * Get days since a date
   */
  private getDaysSince(date: Date): number {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }
}
