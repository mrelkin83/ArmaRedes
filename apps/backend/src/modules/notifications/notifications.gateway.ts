import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    // Se evalúa en cada conexión (no al cargar el módulo) para leer CORS_ORIGIN
    // ya cargado; lista separada por comas, igual que el CORS HTTP de main.ts.
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void
    ) => {
      const allowed = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);
      // Sin cabecera Origin (clientes nativos, mismo origen vía nginx) se permite.
      callback(null, !origin || allowed.includes(origin));
    },
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private userSockets = new Map<string, Set<string>>(); // userId -> Set of socketIds

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Client ${client.id} attempted to connect without token`);
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      // El JWT de acceso guarda el id del usuario en `sub`; `userId` no existe
      // en el payload y dejaba todos los sockets en la sala `user:undefined`.
      const userId = payload.sub ?? payload.userId;
      const campaignId = payload.campaignId;
      if (!userId) {
        this.logger.warn(`Client ${client.id} sent a token without subject`);
        client.disconnect();
        return;
      }

      client.data.userId = userId;
      client.data.campaignId = campaignId;

      // Add socket to user's socket set
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId).add(client.id);

      // Join room for user-specific notifications
      client.join(`user:${userId}`);
      // Join room for campaign-wide notifications
      client.join(`campaign:${campaignId}`);

      this.logger.log(`Client ${client.id} connected - User: ${userId}, Campaign: ${campaignId}`);

      // Send connection confirmation
      client.emit('connected', {
        message: 'Successfully connected to notifications',
        userId,
        campaignId,
      });
    } catch (error: any) {
      this.logger.error(
        `Error authenticating client ${client.id}:`,
        error?.message || 'Unknown error'
      );
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;

    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(client.id);

      // Remove user entry if no more sockets
      if (this.userSockets.get(userId).size === 0) {
        this.userSockets.delete(userId);
      }
    }

    this.logger.log(`Client ${client.id} disconnected - User: ${userId}`);
  }

  // Las salas salen siempre de la identidad autenticada del socket, nunca del
  // cuerpo del mensaje: si no, cualquier cliente podría unirse a la sala de otro
  // usuario o de otra campaña y leer sus notificaciones.
  @SubscribeMessage('subscribe')
  handleSubscribe(@ConnectedSocket() client: Socket) {
    const { userId, campaignId } = client.data;
    client.join(`user:${userId}`);
    client.join(`campaign:${campaignId}`);

    return { event: 'subscribed', data: { userId, campaignId } };
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(@ConnectedSocket() client: Socket) {
    const { userId, campaignId } = client.data;
    client.leave(`user:${userId}`);
    client.leave(`campaign:${campaignId}`);

    return { event: 'unsubscribed', data: { userId, campaignId } };
  }

  // Emit notification to specific user
  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
    this.logger.debug(`Emitted ${event} to user ${userId}`);
  }

  // Emit notification to all users in a campaign
  emitToCampaign(campaignId: string, event: string, data: any) {
    this.server.to(`campaign:${campaignId}`).emit(event, data);
    this.logger.debug(`Emitted ${event} to campaign ${campaignId}`);
  }

  // Emit new notification event
  emitNewNotification(userId: string, notification: any) {
    this.emitToUser(userId, 'new-notification', notification);
  }

  // Emit notification read event
  emitNotificationRead(userId: string, notificationId: string) {
    this.emitToUser(userId, 'notification-read', { notificationId });
  }

  // Emit all notifications marked as read
  emitAllNotificationsRead(userId: string) {
    this.emitToUser(userId, 'all-notifications-read', {});
  }

  // Emit notification deleted event
  emitNotificationDeleted(userId: string, notificationId: string) {
    this.emitToUser(userId, 'notification-deleted', { notificationId });
  }

  // Emit unread count update
  emitUnreadCountUpdate(userId: string, count: number) {
    this.emitToUser(userId, 'unread-count-update', { count });
  }

  // Get connected users count
  getConnectedUsersCount(): number {
    return this.userSockets.size;
  }

  // Check if user is connected
  isUserConnected(userId: string): boolean {
    return this.userSockets.has(userId) && this.userSockets.get(userId).size > 0;
  }
}
