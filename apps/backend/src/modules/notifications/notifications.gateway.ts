import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://localhost:3003',
    ],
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
      const userId = payload.userId;
      const campaignId = payload.campaignId;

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

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; campaignId: string }
  ) {
    client.join(`user:${data.userId}`);
    client.join(`campaign:${data.campaignId}`);

    return {
      event: 'subscribed',
      data: {
        userId: data.userId,
        campaignId: data.campaignId,
      },
    };
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; campaignId: string }
  ) {
    client.leave(`user:${data.userId}`);
    client.leave(`campaign:${data.campaignId}`);

    return {
      event: 'unsubscribed',
      data: {
        userId: data.userId,
        campaignId: data.campaignId,
      },
    };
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
