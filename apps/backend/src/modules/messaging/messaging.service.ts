import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { WhatsAppService } from './whatsapp.service';
import { SmsService } from './sms.service';
import { EmailService } from './email.service';
import { PushNotificationService } from './push-notification.service';
import { MessageResult } from './interfaces/message.interface';

export interface UserNotificationPreferences {
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  push: boolean;
  eventReminders: boolean;
  activityUpdates: boolean;
  gamificationUpdates: boolean;
  systemAnnouncements: boolean;
}

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private whatsAppService: WhatsAppService,
    private smsService: SmsService,
    private emailService: EmailService,
    private pushService: PushNotificationService,
  ) {}

  /**
   * Get user's notification preferences.
   *
   * Las preferencias viven en `notification_preferences`; antes se leía una
   * columna `users.preferences` que no existe, de modo que siempre se
   * devolvían los valores por defecto y la actualización fallaba.
   */
  async getUserPreferences(campaignId: string, userId: string): Promise<UserNotificationPreferences> {
    try {
      const prefs = await this.prisma.notificationPreference.findUnique({
        where: { userId },
      });

      if (!prefs) {
        return this.getDefaultPreferences();
      }

      return {
        email: prefs.email,
        sms: prefs.sms,
        whatsapp: prefs.whatsapp,
        push: prefs.push,
        eventReminders: prefs.events,
        activityUpdates: prefs.activities,
        gamificationUpdates: prefs.gamification,
        systemAnnouncements: prefs.system,
      };
    } catch (error: any) {
      this.logger.error(`Failed to get user preferences: ${error?.message}`);
      return this.getDefaultPreferences();
    }
  }

  /**
   * Update user's notification preferences
   */
  async updateUserPreferences(
    campaignId: string,
    userId: string,
    preferences: Partial<UserNotificationPreferences>,
  ): Promise<UserNotificationPreferences> {
    const current = await this.getUserPreferences(campaignId, userId);
    const updated = { ...current, ...preferences };

    const columns = {
      email: updated.email,
      sms: updated.sms,
      whatsapp: updated.whatsapp,
      push: updated.push,
      events: updated.eventReminders,
      activities: updated.activityUpdates,
      gamification: updated.gamificationUpdates,
      system: updated.systemAnnouncements,
    };

    await this.prisma.notificationPreference.upsert({
      where: { userId },
      update: columns,
      create: { userId, ...columns },
    });

    this.logger.log(`Updated notification preferences for user ${userId}`);

    return updated;
  }

  /**
   * Send notification through multiple channels based on user preferences
   */
  async sendNotification(
    campaignId: string,
    userId: string,
    type: 'event' | 'activity' | 'gamification' | 'system',
    message: {
      title: string;
      body: string;
      data?: Record<string, any>;
    },
  ): Promise<MessageResult[]> {
    const results: MessageResult[] = [];

    try {
      const user = await this.getUser(campaignId, userId);

      if (!user) {
        this.logger.warn(`User ${userId} not found`);
        return results;
      }

      const prefs = await this.getUserPreferences(campaignId, userId);

      // Check if user wants this type of notification
      const typeMap = {
        event: 'eventReminders',
        activity: 'activityUpdates',
        gamification: 'gamificationUpdates',
        system: 'systemAnnouncements',
      };

      if (!prefs[typeMap[type]]) {
        this.logger.log(`User ${userId} has disabled ${type} notifications`);
        return results;
      }

      // Send through enabled channels
      if (prefs.email && user.email) {
        const result = await this.emailService.send(
          user.email,
          message.title,
          message.body,
        );
        results.push(result);
      }

      if (prefs.sms && user.phone) {
        const result = await this.smsService.send(user.phone, `${message.title}\n\n${message.body}`);
        results.push(result);
      }

      if (prefs.whatsapp && user.phone) {
        const result = await this.whatsAppService.sendText(user.phone, message.body);
        results.push(result);
      }

      if (prefs.push) {
        // Get user's device tokens
        const deviceTokens = await this.getUserDeviceTokens(campaignId, userId);
        for (const token of deviceTokens) {
          const result = await this.pushService.sendToDevice(token, {
            title: message.title,
            body: message.body,
            data: message.data,
          });
          results.push(result);
        }
      }

      this.logger.log(`Sent ${results.length} notifications to user ${userId}`);
    } catch (error: any) {
      this.logger.error(`Failed to send notifications: ${error?.message}`);
    }

    return results;
  }

  /**
   * Send event reminder
   */
  async sendEventReminder(
    campaignId: string,
    userId: string,
    eventTitle: string,
    eventDate: string,
    eventLocation?: string,
  ): Promise<MessageResult[]> {
    const results: MessageResult[] = [];

    try {
      const user = await this.getUser(campaignId, userId);
      if (!user) return results;

      const prefs = await this.getUserPreferences(campaignId, userId);

      if (!prefs.eventReminders) return results;

      if (prefs.email && user.email) {
        const result = await this.emailService.sendEventReminder(
          user.email,
          eventTitle,
          eventDate,
          eventLocation,
        );
        results.push(result);
      }

      if (prefs.sms && user.phone) {
        const result = await this.smsService.sendEventReminder(
          user.phone,
          eventTitle,
          eventDate,
          eventLocation,
        );
        results.push(result);
      }

      if (prefs.whatsapp && user.phone) {
        const result = await this.whatsAppService.sendEventReminder(
          user.phone,
          eventTitle,
          eventDate,
          eventLocation,
        );
        results.push(result);
      }

      if (prefs.push) {
        const deviceTokens = await this.getUserDeviceTokens(campaignId, userId);
        for (const token of deviceTokens) {
          const result = await this.pushService.sendEventReminder(
            token,
            eventTitle,
            eventDate,
            '',
          );
          results.push(result);
        }
      }

      this.logger.log(`Sent ${results.length} event reminders to user ${userId}`);
    } catch (error: any) {
      this.logger.error(`Failed to send event reminders: ${error?.message}`);
    }

    return results;
  }

  /**
   * Send activity approval notification
   */
  async sendActivityApproved(
    campaignId: string,
    userId: string,
    activityTitle: string,
    points: number,
  ): Promise<MessageResult[]> {
    const results: MessageResult[] = [];

    try {
      const user = await this.getUser(campaignId, userId);
      if (!user) return results;

      const prefs = await this.getUserPreferences(campaignId, userId);

      if (!prefs.activityUpdates) return results;

      if (prefs.email && user.email) {
        const result = await this.emailService.sendActivityApproved(
          user.email,
          user.fullName,
          activityTitle,
          points,
        );
        results.push(result);
      }

      if (prefs.sms && user.phone) {
        const result = await this.smsService.sendActivityApproved(
          user.phone,
          activityTitle,
          points,
        );
        results.push(result);
      }

      if (prefs.whatsapp && user.phone) {
        const result = await this.whatsAppService.sendActivityApproved(
          user.phone,
          activityTitle,
          points,
        );
        results.push(result);
      }

      if (prefs.push) {
        const deviceTokens = await this.getUserDeviceTokens(campaignId, userId);
        for (const token of deviceTokens) {
          const result = await this.pushService.sendActivityApproved(
            token,
            activityTitle,
            points,
          );
          results.push(result);
        }
      }

      this.logger.log(`Sent ${results.length} activity approval notifications to user ${userId}`);
    } catch (error: any) {
      this.logger.error(`Failed to send activity approval notifications: ${error?.message}`);
    }

    return results;
  }

  /**
   * Send welcome message
   */
  async sendWelcome(
    campaignId: string,
    userId: string,
    campaignName: string,
  ): Promise<MessageResult[]> {
    const results: MessageResult[] = [];

    try {
      const user = await this.getUser(campaignId, userId);
      if (!user) return results;

      if (user.email) {
        const result = await this.emailService.sendWelcome(
          user.email,
          user.fullName,
          campaignName,
        );
        results.push(result);
      }

      if (user.phone) {
        const result = await this.smsService.sendWelcome(
          user.phone,
          user.fullName,
          campaignName,
        );
        results.push(result);
      }

      this.logger.log(`Sent ${results.length} welcome messages to user ${userId}`);
    } catch (error: any) {
      this.logger.error(`Failed to send welcome messages: ${error?.message}`);
    }

    return results;
  }

  /**
   * Get user's device tokens for push notifications
   */
  private async getUserDeviceTokens(campaignId: string, userId: string): Promise<string[]> {
    const schema = await this.getCampaignSchema(campaignId);

    try {
      const devices = await this.prisma.$queryRaw<Array<{ deviceToken: string }>>(Prisma.sql`
        SELECT "deviceToken" FROM ${Prisma.raw(`"${schema}"."user_devices"`)}
        WHERE "userId" = ${userId}
          AND "deviceToken" IS NOT NULL
          AND "isActive" = true
      `);

      return devices.map((d) => d.deviceToken).filter(Boolean);
    } catch (error: any) {
      this.logger.error(`Failed to get device tokens: ${error?.message}`);
      return [];
    }
  }

  /**
   * Datos de contacto del usuario dentro del schema del tenant.
   */
  private async getUser(
    campaignId: string,
    userId: string,
  ): Promise<{ email: string; phone: string; fullName: string } | null> {
    const schema = await this.getCampaignSchema(campaignId);

    const users = await this.prisma.$queryRaw<
      Array<{ email: string; phone: string; fullName: string }>
    >(Prisma.sql`
      SELECT "email", "phone", "fullName"
      FROM ${Prisma.raw(`"${schema}"."users"`)}
      WHERE "id" = ${userId}
      LIMIT 1
    `);

    return users[0] ?? null;
  }

  /**
   * Get default notification preferences
   */
  private getDefaultPreferences(): UserNotificationPreferences {
    return {
      email: true,
      sms: false,
      whatsapp: false,
      push: true,
      eventReminders: true,
      activityUpdates: true,
      gamificationUpdates: true,
      systemAnnouncements: true,
    };
  }

  /**
   * Get campaign schema
   */
  private async getCampaignSchema(campaignId: string): Promise<string> {
    return this.tenantSchema.getSchemaName(campaignId);
  }
}
