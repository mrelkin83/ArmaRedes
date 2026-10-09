import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { MessageResult, PushNotificationPayload } from './interfaces/message.interface';

@Injectable()
export class PushNotificationService {
  private readonly logger = new Logger(PushNotificationService.name);
  private enabled: boolean;
  private firebaseApp: admin.app.App | null = null;

  constructor(private configService: ConfigService) {
    this.enabled = this.configService.get<boolean>('PUSH_ENABLED', false);

    if (this.enabled) {
      this.initializeFirebase();
    } else {
      this.logger.warn('Push notifications disabled');
    }
  }

  /**
   * Initialize Firebase Admin SDK
   */
  private initializeFirebase() {
    try {
      const serviceAccountPath = this.configService.get<string>('FIREBASE_SERVICE_ACCOUNT_PATH');
      const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID');

      if (serviceAccountPath) {
        // Load service account from file
        // La ruta del service account se resuelve en tiempo de ejecucion
        // desde la configuracion, asi que no puede ser un import estatico.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const serviceAccount = require(serviceAccountPath);

        this.firebaseApp = admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId,
        });

        this.logger.log('Firebase Admin SDK initialized');
      } else {
        // Try to initialize with environment variables
        const credentials = {
          projectId,
          clientEmail: this.configService.get<string>('FIREBASE_CLIENT_EMAIL'),
          privateKey: this.configService.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
        };

        if (credentials.projectId && credentials.clientEmail && credentials.privateKey) {
          this.firebaseApp = admin.initializeApp({
            credential: admin.credential.cert(credentials as admin.ServiceAccount),
            projectId: credentials.projectId,
          });

          this.logger.log('Firebase Admin SDK initialized with environment credentials');
        } else {
          this.logger.warn('Firebase credentials not configured properly');
          this.enabled = false;
        }
      }
    } catch (error: any) {
      this.logger.error(`Failed to initialize Firebase: ${error?.message}`);
      this.enabled = false;
    }
  }

  /**
   * Send push notification to a single device
   */
  async sendToDevice(
    deviceToken: string,
    payload: PushNotificationPayload
  ): Promise<MessageResult> {
    if (!this.enabled || !this.firebaseApp) {
      this.logger.warn('Push notifications disabled, skipping');
      return { success: false, error: 'Push notifications disabled', provider: 'push' };
    }

    try {
      const message: admin.messaging.Message = {
        token: deviceToken,
        notification: {
          title: payload.title,
          body: payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
        },
        data: payload.data || {},
        ...(payload.actionUrl && {
          webpush: {
            fcmOptions: {
              link: payload.actionUrl,
            },
          },
        }),
      };

      const messageId = await admin.messaging().send(message);

      this.logger.log(`Push notification sent, ID: ${messageId}`);

      return {
        success: true,
        messageId,
        provider: 'push',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send push notification: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'push',
      };
    }
  }

  /**
   * Send push notification to multiple devices
   */
  async sendToDevices(
    deviceTokens: string[],
    payload: PushNotificationPayload
  ): Promise<MessageResult[]> {
    if (!this.enabled || !this.firebaseApp) {
      this.logger.warn('Push notifications disabled, skipping');
      return deviceTokens.map(() => ({
        success: false,
        error: 'Push notifications disabled',
        provider: 'push' as const,
      }));
    }

    const results: MessageResult[] = [];

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens: deviceTokens,
        notification: {
          title: payload.title,
          body: payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
        },
        data: payload.data || {},
        ...(payload.actionUrl && {
          webpush: {
            fcmOptions: {
              link: payload.actionUrl,
            },
          },
        }),
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      this.logger.log(`Sent ${response.successCount}/${deviceTokens.length} push notifications`);

      response.responses.forEach((resp, _idx) => {
        if (resp.success) {
          results.push({
            success: true,
            messageId: resp.messageId,
            provider: 'push',
          });
        } else {
          results.push({
            success: false,
            error: resp.error?.message || 'Unknown error',
            provider: 'push',
          });
        }
      });
    } catch (error: any) {
      this.logger.error(`Failed to send multicast push: ${error?.message}`);
      deviceTokens.forEach(() => {
        results.push({
          success: false,
          error: error?.message || 'Unknown error',
          provider: 'push',
        });
      });
    }

    return results;
  }

  /**
   * Send push notification to a topic
   */
  async sendToTopic(topic: string, payload: PushNotificationPayload): Promise<MessageResult> {
    if (!this.enabled || !this.firebaseApp) {
      this.logger.warn('Push notifications disabled, skipping');
      return { success: false, error: 'Push notifications disabled', provider: 'push' };
    }

    try {
      const message: admin.messaging.Message = {
        topic,
        notification: {
          title: payload.title,
          body: payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
        },
        data: payload.data || {},
      };

      const messageId = await admin.messaging().send(message);

      this.logger.log(`Push notification sent to topic ${topic}, ID: ${messageId}`);

      return {
        success: true,
        messageId,
        provider: 'push',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send topic push: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'push',
      };
    }
  }

  /**
   * Subscribe device to topic
   */
  async subscribeToTopic(deviceTokens: string[], topic: string): Promise<void> {
    if (!this.enabled || !this.firebaseApp) {
      throw new Error('Push notifications disabled');
    }

    try {
      await admin.messaging().subscribeToTopic(deviceTokens, topic);
      this.logger.log(`Subscribed ${deviceTokens.length} devices to topic ${topic}`);
    } catch (error: any) {
      this.logger.error(`Failed to subscribe to topic: ${error?.message}`);
      throw error;
    }
  }

  /**
   * Unsubscribe device from topic
   */
  async unsubscribeFromTopic(deviceTokens: string[], topic: string): Promise<void> {
    if (!this.enabled || !this.firebaseApp) {
      throw new Error('Push notifications disabled');
    }

    try {
      await admin.messaging().unsubscribeFromTopic(deviceTokens, topic);
      this.logger.log(`Unsubscribed ${deviceTokens.length} devices from topic ${topic}`);
    } catch (error: any) {
      this.logger.error(`Failed to unsubscribe from topic: ${error?.message}`);
      throw error;
    }
  }

  /**
   * Send event reminder push notification
   */
  async sendEventReminder(
    deviceToken: string,
    eventTitle: string,
    eventDate: string,
    eventId: string
  ): Promise<MessageResult> {
    return this.sendToDevice(deviceToken, {
      title: 'Recordatorio de Evento',
      body: `${eventTitle} - ${eventDate}`,
      data: {
        type: 'EVENT_REMINDER',
        eventId,
      },
      actionUrl: `/eventos/${eventId}`,
    });
  }

  /**
   * Send activity approved push notification
   */
  async sendActivityApproved(
    deviceToken: string,
    activityTitle: string,
    points: number
  ): Promise<MessageResult> {
    return this.sendToDevice(deviceToken, {
      title: '✅ Actividad Aprobada',
      body: `${activityTitle} - Has ganado ${points} puntos`,
      data: {
        type: 'ACTIVITY_APPROVED',
        points: points.toString(),
      },
      actionUrl: '/actividades',
    });
  }

  /**
   * Send badge earned push notification
   */
  async sendBadgeEarned(
    deviceToken: string,
    badgeName: string,
    badgeImageUrl?: string
  ): Promise<MessageResult> {
    return this.sendToDevice(deviceToken, {
      title: '🏆 Nueva Insignia',
      body: `¡Has ganado la insignia "${badgeName}"!`,
      imageUrl: badgeImageUrl,
      data: {
        type: 'BADGE_EARNED',
        badgeName,
      },
      actionUrl: '/gamificacion',
    });
  }
}
