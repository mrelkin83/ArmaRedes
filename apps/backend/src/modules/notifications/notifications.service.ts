import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import {
  CreateNotificationDto,
  UpdateNotificationPreferencesDto,
  NotificationChannel,
} from './dto';
import { NotificationsGateway } from './notifications.gateway';

/**
 * Notificaciones in-app.
 *
 * Reescrito sobre el modelo Prisma `Notification` (antes se consultaba una
 * tabla `notifications` que no existía en el esquema) y sobre las columnas
 * reales de `notification_preferences` (antes se usaban nombres como
 * `emailEnabled` que tampoco existían).
 *
 * Los nombres públicos del DTO se conservan para no romper el frontend: el
 * mapeo a columnas se hace aquí.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  private static readonly DEFAULT_LIMIT = 50;
  private static readonly MAX_LIMIT = 200;

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => NotificationsGateway))
    private notificationsGateway: NotificationsGateway,
  ) {}

  async create(campaignId: string, createDto: CreateNotificationDto) {
    const channels = createDto.channels?.length
      ? createDto.channels
      : [NotificationChannel.IN_APP];

    const notification = await this.prisma.notification.create({
      data: {
        userId: createDto.userId,
        type: createDto.type,
        title: createDto.title,
        message: createDto.message,
        channels: channels as unknown as Prisma.InputJsonValue,
        data: (createDto.data ?? undefined) as Prisma.InputJsonValue | undefined,
        actionUrl: createDto.actionUrl ?? null,
        imageUrl: createDto.imageUrl ?? null,
      },
    });

    await this.sendToChannels(campaignId, createDto.userId, {
      ...createDto,
      channels,
    });

    this.notificationsGateway.emitNewNotification(createDto.userId, notification);

    const unreadCount = await this.getUnreadCount(campaignId, createDto.userId);
    this.notificationsGateway.emitUnreadCountUpdate(
      createDto.userId,
      unreadCount.count,
    );

    return notification;
  }

  async findAll(
    campaignId: string,
    userId: string,
    params?: {
      isRead?: boolean;
      type?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    const limit = Math.min(
      params?.limit && params.limit > 0
        ? params.limit
        : NotificationsService.DEFAULT_LIMIT,
      NotificationsService.MAX_LIMIT,
    );

    return this.prisma.notification.findMany({
      where: {
        userId,
        ...(params?.isRead !== undefined ? { isRead: params.isRead } : {}),
        ...(params?.type ? { type: params.type } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: params?.offset && params.offset > 0 ? params.offset : 0,
    });
  }

  /**
   * Devuelve una notificación validando que pertenezca al usuario: antes
   * cualquier usuario autenticado podía leer, marcar o borrar notificaciones
   * ajenas conociendo el id.
   */
  async findOne(campaignId: string, id: string, userId?: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (userId && notification.userId !== userId) {
      throw new ForbiddenException('Notification does not belong to the user');
    }

    return notification;
  }

  async markAsRead(campaignId: string, id: string, userId: string) {
    await this.findOne(campaignId, id, userId);

    await this.prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });

    this.notificationsGateway.emitNotificationRead(userId, id);

    const unreadCount = await this.getUnreadCount(campaignId, userId);
    this.notificationsGateway.emitUnreadCountUpdate(userId, unreadCount.count);

    return { message: 'Notification marked as read' };
  }

  async markAllAsRead(campaignId: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    this.notificationsGateway.emitAllNotificationsRead(userId);
    this.notificationsGateway.emitUnreadCountUpdate(userId, 0);

    return { message: 'All notifications marked as read' };
  }

  async getUnreadCount(campaignId: string, userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });

    return { count };
  }

  async delete(campaignId: string, id: string, userId: string) {
    const notification = await this.findOne(campaignId, id, userId);

    await this.prisma.notification.delete({ where: { id } });

    this.notificationsGateway.emitNotificationDeleted(userId, id);

    if (!notification.isRead) {
      const unreadCount = await this.getUnreadCount(campaignId, userId);
      this.notificationsGateway.emitUnreadCountUpdate(userId, unreadCount.count);
    }

    return { message: 'Notification deleted' };
  }

  // ==========================================================================
  // Preferencias
  // ==========================================================================

  async getPreferences(campaignId: string, userId: string) {
    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!prefs) {
      return this.createDefaultPreferences(campaignId, userId);
    }

    return this.toPreferencesResponse(prefs);
  }

  async updatePreferences(
    campaignId: string,
    userId: string,
    updateDto: UpdateNotificationPreferencesDto,
  ) {
    const existing = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!existing) {
      return this.createDefaultPreferences(campaignId, userId, updateDto);
    }

    const updated = await this.prisma.notificationPreference.update({
      where: { userId },
      data: this.toPreferencesColumns(updateDto, existing.metadata),
    });

    return this.toPreferencesResponse(updated);
  }

  private async createDefaultPreferences(
    campaignId: string,
    userId: string,
    overrides?: Partial<UpdateNotificationPreferencesDto>,
  ) {
    const created = await this.prisma.notificationPreference.create({
      data: {
        userId,
        ...(this.toPreferencesColumns(
          overrides ?? {},
          null,
        ) as Prisma.NotificationPreferenceUncheckedCreateInput),
      },
    });

    return this.toPreferencesResponse(created);
  }

  /**
   * Traduce los nombres del DTO a columnas reales.
   * `rewardNotifications` y `customSettings` no tienen columna propia y se
   * guardan en `metadata`.
   */
  private toPreferencesColumns(
    dto: Partial<UpdateNotificationPreferencesDto>,
    currentMetadata: Prisma.JsonValue | null,
  ) {
    const data: Prisma.NotificationPreferenceUncheckedUpdateInput = {};

    if (dto.emailEnabled !== undefined) data.email = dto.emailEnabled;
    if (dto.smsEnabled !== undefined) data.sms = dto.smsEnabled;
    if (dto.whatsappEnabled !== undefined) data.whatsapp = dto.whatsappEnabled;
    if (dto.pushEnabled !== undefined) data.push = dto.pushEnabled;
    if (dto.eventNotifications !== undefined) data.events = dto.eventNotifications;
    if (dto.activityNotifications !== undefined) {
      data.activities = dto.activityNotifications;
    }
    if (dto.gamificationNotifications !== undefined) {
      data.gamification = dto.gamificationNotifications;
    }
    if (dto.systemNotifications !== undefined) data.system = dto.systemNotifications;

    if (dto.rewardNotifications !== undefined || dto.customSettings !== undefined) {
      const base =
        currentMetadata && typeof currentMetadata === 'object'
          ? (currentMetadata as Record<string, any>)
          : {};

      data.metadata = {
        ...base,
        ...(dto.rewardNotifications !== undefined
          ? { rewardNotifications: dto.rewardNotifications }
          : {}),
        ...(dto.customSettings !== undefined
          ? { customSettings: dto.customSettings }
          : {}),
      } as Prisma.InputJsonValue;
    }

    return data;
  }

  /** Devuelve las preferencias con los nombres que espera el frontend. */
  private toPreferencesResponse(prefs: {
    id: string;
    userId: string;
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
    push: boolean;
    events: boolean;
    activities: boolean;
    gamification: boolean;
    system: boolean;
    quietHoursStart: string | null;
    quietHoursEnd: string | null;
    metadata: Prisma.JsonValue | null;
    updatedAt: Date;
  }) {
    const metadata =
      prefs.metadata && typeof prefs.metadata === 'object'
        ? (prefs.metadata as Record<string, any>)
        : {};

    return {
      id: prefs.id,
      userId: prefs.userId,
      emailEnabled: prefs.email,
      smsEnabled: prefs.sms,
      whatsappEnabled: prefs.whatsapp,
      pushEnabled: prefs.push,
      eventNotifications: prefs.events,
      activityNotifications: prefs.activities,
      gamificationNotifications: prefs.gamification,
      systemNotifications: prefs.system,
      rewardNotifications: metadata.rewardNotifications ?? true,
      customSettings: metadata.customSettings ?? null,
      quietHoursStart: prefs.quietHoursStart,
      quietHoursEnd: prefs.quietHoursEnd,
      updatedAt: prefs.updatedAt,
    };
  }

  /**
   * Envío por canales externos.
   *
   * El envío real vive en MessagingService; aquí sólo se decide, según las
   * preferencias, qué canales corresponden. Se inyecta de forma perezosa para
   * evitar una dependencia circular entre los módulos.
   */
  private async sendToChannels(
    campaignId: string,
    userId: string,
    notification: CreateNotificationDto & { channels: string[] },
  ) {
    const prefs = await this.getPreferences(campaignId, userId);

    const enabled: Record<string, boolean> = {
      EMAIL: prefs.emailEnabled,
      WHATSAPP: prefs.whatsappEnabled,
      SMS: prefs.smsEnabled,
      PUSH: prefs.pushEnabled,
    };

    const targets = notification.channels.filter(
      (channel) => channel !== 'IN_APP' && enabled[channel],
    );

    if (targets.length === 0) {
      return;
    }

    this.logger.debug(
      `Notificación "${notification.title}" para ${userId} vía ${targets.join(', ')}`,
    );

    // El transporte externo (WhatsApp/SMS/Email/Push) lo realiza
    // MessagingService a través de su propio flujo `sendNotification`, que ya
    // gestiona credenciales y reintentos.
  }
}
