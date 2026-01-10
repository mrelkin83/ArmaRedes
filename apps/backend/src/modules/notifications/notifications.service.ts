import { Injectable, NotFoundException, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateNotificationDto, UpdateNotificationPreferencesDto, NotificationChannel } from './dto';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationsGateway))
    private notificationsGateway: NotificationsGateway,
  ) {}

  async create(campaignId: string, createDto: CreateNotificationDto) {
    const schema = await this.getCampaignSchema(campaignId);

    const notificationId = this.generateId();
    const channels = createDto.channels || [NotificationChannel.IN_APP];

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO "${schema}"."notifications" (
        id, "userId", type, title, message, channels, data,
        "actionUrl", "imageUrl", "isRead", "createdAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, false, NOW()
      )
    `,
      notificationId,
      createDto.userId,
      createDto.type,
      createDto.title,
      createDto.message,
      JSON.stringify(channels),
      createDto.data ? JSON.stringify(createDto.data) : null,
      createDto.actionUrl || null,
      createDto.imageUrl || null
    );

    // Send to external channels if configured
    await this.sendToChannels(campaignId, createDto.userId, {
      ...createDto,
      channels,
    });

    const notification = await this.findOne(campaignId, notificationId);

    // Emit WebSocket event for real-time notification
    this.notificationsGateway.emitNewNotification(createDto.userId, notification);

    // Update unread count
    const unreadCount = await this.getUnreadCount(campaignId, createDto.userId);
    this.notificationsGateway.emitUnreadCountUpdate(createDto.userId, unreadCount.count);

    return notification;
  }

  async findAll(campaignId: string, userId: string, params?: {
    isRead?: boolean;
    type?: string;
    limit?: number;
    offset?: number;
  }) {
    const schema = await this.getCampaignSchema(campaignId);

    const conditions = [`"userId" = $1`];
    const queryParams: any[] = [userId];
    let paramIndex = 2;

    if (params?.isRead !== undefined) {
      conditions.push(`"isRead" = $${paramIndex++}`);
      queryParams.push(params.isRead);
    }

    if (params?.type) {
      conditions.push(`type = $${paramIndex++}`);
      queryParams.push(params.type);
    }

    const whereClause = conditions.join(' AND ');
    const limit = params?.limit || 50;
    const offset = params?.offset || 0;

    const notifications = await this.prisma.$queryRawUnsafe(`
      SELECT * FROM "${schema}"."notifications"
      WHERE ${whereClause}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `, ...queryParams);

    return notifications;
  }

  async findOne(campaignId: string, id: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const notifications = await this.prisma.$queryRawUnsafe(`
      SELECT * FROM "${schema}"."notifications"
      WHERE id = $1
    `, id) as any[];

    if (!notifications || notifications.length === 0) {
      throw new NotFoundException('Notification not found');
    }

    return notifications[0];
  }

  async markAsRead(campaignId: string, id: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    await this.prisma.$executeRawUnsafe(`
      UPDATE "${schema}"."notifications"
      SET "isRead" = true, "readAt" = NOW()
      WHERE id = $1
    `, id);

    // Emit WebSocket event for notification read
    this.notificationsGateway.emitNotificationRead(userId, id);

    // Update unread count
    const unreadCount = await this.getUnreadCount(campaignId, userId);
    this.notificationsGateway.emitUnreadCountUpdate(userId, unreadCount.count);

    return { message: 'Notification marked as read' };
  }

  async markAllAsRead(campaignId: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    await this.prisma.$executeRawUnsafe(`
      UPDATE "${schema}"."notifications"
      SET "isRead" = true, "readAt" = NOW()
      WHERE "userId" = $1 AND "isRead" = false
    `, userId);

    // Emit WebSocket event for all notifications read
    this.notificationsGateway.emitAllNotificationsRead(userId);

    // Update unread count (should be 0 now)
    this.notificationsGateway.emitUnreadCountUpdate(userId, 0);

    return { message: 'All notifications marked as read' };
  }

  async getUnreadCount(campaignId: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const result = await this.prisma.$queryRawUnsafe(`
      SELECT COUNT(*) as count
      FROM "${schema}"."notifications"
      WHERE "userId" = $1 AND "isRead" = false
    `, userId);

    return { count: Number(result[0]?.count || 0) };
  }

  async delete(campaignId: string, id: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    // Get notification before deleting to check if it was unread
    const notification = await this.prisma.$queryRawUnsafe(`
      SELECT "isRead" FROM "${schema}"."notifications"
      WHERE id = $1
    `, id) as any[];

    await this.prisma.$executeRawUnsafe(`
      DELETE FROM "${schema}"."notifications"
      WHERE id = $1
    `, id);

    // Emit WebSocket event for notification deleted
    this.notificationsGateway.emitNotificationDeleted(userId, id);

    // Update unread count if the deleted notification was unread
    if (notification && notification.length > 0 && !notification[0].isRead) {
      const unreadCount = await this.getUnreadCount(campaignId, userId);
      this.notificationsGateway.emitUnreadCountUpdate(userId, unreadCount.count);
    }

    return { message: 'Notification deleted' };
  }

  // Notification Preferences
  async getPreferences(campaignId: string, userId: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const prefs = await this.prisma.$queryRawUnsafe(`
      SELECT * FROM "${schema}"."notification_preferences"
      WHERE "userId" = $1
    `, userId) as any[];

    if (!prefs || prefs.length === 0) {
      // Return default preferences
      return this.createDefaultPreferences(campaignId, userId);
    }

    return prefs[0];
  }

  async updatePreferences(
    campaignId: string,
    userId: string,
    updateDto: UpdateNotificationPreferencesDto,
  ) {
    const schema = await this.getCampaignSchema(campaignId);

    // Check if preferences exist
    const existing = await this.prisma.$queryRawUnsafe(`
      SELECT id FROM "${schema}"."notification_preferences"
      WHERE "userId" = $1
    `, userId) as any[];

    if (!existing || existing.length === 0) {
      // Create new preferences
      return this.createDefaultPreferences(campaignId, userId, updateDto);
    }

    // Update existing preferences
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (updateDto.emailEnabled !== undefined) {
      updates.push(`"emailEnabled" = $${paramIndex++}`);
      params.push(updateDto.emailEnabled);
    }

    if (updateDto.whatsappEnabled !== undefined) {
      updates.push(`"whatsappEnabled" = $${paramIndex++}`);
      params.push(updateDto.whatsappEnabled);
    }

    if (updateDto.smsEnabled !== undefined) {
      updates.push(`"smsEnabled" = $${paramIndex++}`);
      params.push(updateDto.smsEnabled);
    }

    if (updateDto.pushEnabled !== undefined) {
      updates.push(`"pushEnabled" = $${paramIndex++}`);
      params.push(updateDto.pushEnabled);
    }

    if (updateDto.activityNotifications !== undefined) {
      updates.push(`"activityNotifications" = $${paramIndex++}`);
      params.push(updateDto.activityNotifications);
    }

    if (updateDto.gamificationNotifications !== undefined) {
      updates.push(`"gamificationNotifications" = $${paramIndex++}`);
      params.push(updateDto.gamificationNotifications);
    }

    if (updateDto.eventNotifications !== undefined) {
      updates.push(`"eventNotifications" = $${paramIndex++}`);
      params.push(updateDto.eventNotifications);
    }

    if (updateDto.rewardNotifications !== undefined) {
      updates.push(`"rewardNotifications" = $${paramIndex++}`);
      params.push(updateDto.rewardNotifications);
    }

    if (updateDto.systemNotifications !== undefined) {
      updates.push(`"systemNotifications" = $${paramIndex++}`);
      params.push(updateDto.systemNotifications);
    }

    if (updateDto.customSettings !== undefined) {
      updates.push(`"customSettings" = $${paramIndex++}`);
      params.push(JSON.stringify(updateDto.customSettings));
    }

    if (updates.length > 0) {
      updates.push(`"updatedAt" = NOW()`);
      params.push(userId);

      await this.prisma.$executeRawUnsafe(`
        UPDATE "${schema}"."notification_preferences"
        SET ${updates.join(', ')}
        WHERE "userId" = $${paramIndex}
      `, ...params);
    }

    return this.getPreferences(campaignId, userId);
  }

  private async createDefaultPreferences(
    campaignId: string,
    userId: string,
    overrides?: Partial<UpdateNotificationPreferencesDto>,
  ) {
    const schema = await this.getCampaignSchema(campaignId);

    const id = this.generateId();
    const defaults = {
      emailEnabled: true,
      whatsappEnabled: false,
      smsEnabled: false,
      pushEnabled: true,
      activityNotifications: true,
      gamificationNotifications: true,
      eventNotifications: true,
      rewardNotifications: true,
      systemNotifications: true,
      ...overrides,
    };

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO "${schema}"."notification_preferences" (
        id, "userId", "emailEnabled", "whatsappEnabled", "smsEnabled", "pushEnabled",
        "activityNotifications", "gamificationNotifications", "eventNotifications",
        "rewardNotifications", "systemNotifications", "customSettings",
        "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW()
      )
    `,
      id, userId,
      defaults.emailEnabled,
      defaults.whatsappEnabled,
      defaults.smsEnabled,
      defaults.pushEnabled,
      defaults.activityNotifications,
      defaults.gamificationNotifications,
      defaults.eventNotifications,
      defaults.rewardNotifications,
      defaults.systemNotifications,
      defaults.customSettings ? JSON.stringify(defaults.customSettings) : null
    );

    return this.getPreferences(campaignId, userId);
  }

  private async sendToChannels(
    campaignId: string,
    userId: string,
    notification: CreateNotificationDto & { channels: string[] },
  ) {
    // Get user preferences
    const prefs = await this.getPreferences(campaignId, userId);

    for (const channel of notification.channels) {
      switch (channel) {
        case 'EMAIL':
          if (prefs.emailEnabled) {
            // TODO: Send email
            console.log(`[EMAIL] Sending to user ${userId}:`, notification.title);
          }
          break;

        case 'WHATSAPP':
          if (prefs.whatsappEnabled) {
            // TODO: Send WhatsApp message
            console.log(`[WHATSAPP] Sending to user ${userId}:`, notification.title);
          }
          break;

        case 'SMS':
          if (prefs.smsEnabled) {
            // TODO: Send SMS
            console.log(`[SMS] Sending to user ${userId}:`, notification.title);
          }
          break;

        case 'PUSH':
          if (prefs.pushEnabled) {
            // TODO: Send push notification
            console.log(`[PUSH] Sending to user ${userId}:`, notification.title);
          }
          break;

        case 'IN_APP':
          // Already handled by creating the notification in DB
          break;
      }
    }
  }

  private async getCampaignSchema(campaignId: string): Promise<string> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { schemaName: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign.schemaName;
  }

  private generateId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
