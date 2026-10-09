import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationChannel } from '../notifications/dto/create-notification.dto';
import { CreateReminderDto, ReminderTiming, ReminderType } from './dto/create-reminder.dto';

@Injectable()
export class EventRemindersService {
  private readonly logger = new Logger(EventRemindersService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private notificationsService: NotificationsService
  ) {}

  /**
   * Create a reminder for an event
   */
  async createReminder(campaignId: string, userId: string, reminderDto: CreateReminderDto) {
    const { eventId, type, timing, minutesBefore } = reminderDto;

    // Get event details
    const event = await this.getEventDetails(campaignId, eventId);

    // Calculate reminder time
    const reminderTime = this.calculateReminderTime(
      new Date(event.startDate),
      timing,
      minutesBefore
    );

    // Store reminder in database
    const schema = await this.getCampaignSchema(campaignId);
    const reminderId = this.generateId();

    await this.prisma.$executeRawUnsafe(
      `
      INSERT INTO "${schema}"."event_reminders" (
        id, "eventId", "userId", type, timing, "reminderTime", sent, "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, $4, $5, $6, false, NOW(), NOW())
    `,
      reminderId,
      eventId,
      userId,
      type,
      timing,
      reminderTime
    );

    return {
      id: reminderId,
      eventId,
      userId,
      type,
      timing,
      reminderTime,
      sent: false,
    };
  }

  /**
   * Get user's reminders for an event
   */
  async getUserEventReminders(campaignId: string, eventId: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const reminders = (await this.prisma.$queryRawUnsafe(
      `
      SELECT * FROM "${schema}"."event_reminders"
      WHERE "eventId" = $1 AND "userId" = $2
      ORDER BY "reminderTime" ASC
    `,
      eventId,
      userId
    )) as any[];

    return reminders || [];
  }

  /**
   * Delete a reminder
   */
  async deleteReminder(campaignId: string, reminderId: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    await this.prisma.$executeRawUnsafe(
      `
      DELETE FROM "${schema}"."event_reminders"
      WHERE id = $1 AND "userId" = $2
    `,
      reminderId,
      userId
    );

    return { message: 'Reminder deleted successfully' };
  }

  /**
   * Process pending reminders (to be called by a cron job)
   */
  async processPendingReminders(campaignId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    // Get all pending reminders that should be sent now
    const pendingReminders = (await this.prisma.$queryRawUnsafe(`
      SELECT r.*, e.title as "eventTitle", e."startDate", u."fullName", u.email
      FROM "${schema}"."event_reminders" r
      INNER JOIN "${schema}"."events" e ON r."eventId" = e.id
      INNER JOIN "${schema}"."users" u ON r."userId" = u.id
      WHERE r.sent = false
        AND r."reminderTime" <= NOW()
        AND e."startDate" > NOW()
      ORDER BY r."reminderTime" ASC
      LIMIT 100
    `)) as any[];

    this.logger.log(
      `Processing ${pendingReminders.length} pending reminders for campaign ${campaignId}`
    );

    for (const reminder of pendingReminders) {
      try {
        await this.sendReminder(campaignId, reminder);

        // Mark as sent
        await this.prisma.$executeRawUnsafe(
          `
          UPDATE "${schema}"."event_reminders"
          SET sent = true, "sentAt" = NOW(), "updatedAt" = NOW()
          WHERE id = $1
        `,
          reminder.id
        );

        this.logger.log(`Reminder ${reminder.id} sent successfully`);
      } catch (error: any) {
        this.logger.error(
          `Failed to send reminder ${reminder.id}: ${error?.message || 'Unknown error'}`
        );
      }
    }

    return {
      processed: pendingReminders.length,
      campaign: campaignId,
    };
  }

  /**
   * Send a reminder notification
   */
  private async sendReminder(campaignId: string, reminder: any) {
    const { userId, eventId, eventTitle, startDate, type } = reminder;

    const message = this.generateReminderMessage(eventTitle, new Date(startDate));

    // Map reminder type to notification channel
    const channelMap: Record<ReminderType, NotificationChannel> = {
      [ReminderType.EMAIL]: NotificationChannel.EMAIL,
      [ReminderType.SMS]: NotificationChannel.SMS,
      [ReminderType.IN_APP]: NotificationChannel.IN_APP,
      [ReminderType.PUSH]: NotificationChannel.PUSH,
    };

    await this.notificationsService.create(campaignId, {
      userId,
      type: 'EVENT_REMINDER' as any,
      title: `Recordatorio de Evento`,
      message,
      channels: [channelMap[type as ReminderType]],
      data: {
        eventId,
        eventTitle,
        startDate,
      },
    });
  }

  /**
   * Generate reminder message
   */
  private generateReminderMessage(eventTitle: string, startDate: Date): string {
    const now = new Date();
    const diffMs = startDate.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays >= 1) {
      return `El evento "${eventTitle}" comienza en ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    } else if (diffHours >= 1) {
      return `El evento "${eventTitle}" comienza en ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `El evento "${eventTitle}" comienza en ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}`;
    }
  }

  /**
   * Calculate when the reminder should be sent
   */
  private calculateReminderTime(
    eventStartDate: Date,
    timing: ReminderTiming,
    minutesBefore?: number
  ): Date {
    const reminderTime = new Date(eventStartDate);

    switch (timing) {
      case ReminderTiming.ONE_HOUR_BEFORE:
        reminderTime.setHours(reminderTime.getHours() - 1);
        break;
      case ReminderTiming.THREE_HOURS_BEFORE:
        reminderTime.setHours(reminderTime.getHours() - 3);
        break;
      case ReminderTiming.ONE_DAY_BEFORE:
        reminderTime.setDate(reminderTime.getDate() - 1);
        break;
      case ReminderTiming.THREE_DAYS_BEFORE:
        reminderTime.setDate(reminderTime.getDate() - 3);
        break;
      case ReminderTiming.ONE_WEEK_BEFORE:
        reminderTime.setDate(reminderTime.getDate() - 7);
        break;
      case ReminderTiming.CUSTOM:
        if (minutesBefore) {
          reminderTime.setMinutes(reminderTime.getMinutes() - minutesBefore);
        }
        break;
    }

    return reminderTime;
  }

  /**
   * Get event details
   */
  private async getEventDetails(campaignId: string, eventId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const events = (await this.prisma.$queryRawUnsafe(
      `
      SELECT * FROM "${schema}"."events" WHERE id = $1
    `,
      eventId
    )) as any[];

    if (!events || events.length === 0) {
      throw new Error('Event not found');
    }

    return events[0];
  }

  /**
   * Get campaign schema name
   */
  private async getCampaignSchema(campaignId: string): Promise<string> {
    return this.tenantSchema.getSchemaName(campaignId);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `rem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
