import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import { MessageResult } from './interfaces/message.interface';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly client: Twilio | null = null;
  private readonly fromNumber: string;
  private readonly enabled: boolean;

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID', '');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN', '');
    this.fromNumber = this.configService.get<string>('TWILIO_PHONE_NUMBER', '');
    this.enabled = this.configService.get<boolean>('SMS_ENABLED', false);

    if (this.enabled && accountSid && authToken) {
      this.client = new Twilio(accountSid, authToken);
      this.logger.log('Twilio SMS service initialized');
    } else {
      this.logger.warn('Twilio SMS service disabled or not configured');
    }
  }

  /**
   * Send SMS message
   */
  async send(to: string, message: string): Promise<MessageResult> {
    if (!this.enabled || !this.client) {
      this.logger.warn('SMS is disabled, skipping message');
      return { success: false, error: 'SMS disabled', provider: 'sms' };
    }

    try {
      // Format phone number for Twilio (must include country code)
      const formattedPhone = to.startsWith('+') ? to : `+57${to}`; // Colombia +57

      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: formattedPhone,
      });

      this.logger.log(`SMS sent to ${to}, SID: ${result.sid}`);

      return {
        success: true,
        messageId: result.sid,
        provider: 'sms',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send SMS: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'sms',
      };
    }
  }

  /**
   * Send event reminder via SMS
   */
  async sendEventReminder(
    to: string,
    eventTitle: string,
    eventDate: string,
    eventLocation?: string
  ): Promise<MessageResult> {
    const message =
      `🗓️ Recordatorio de Evento\n\n` +
      `${eventTitle}\n` +
      `📅 ${eventDate}\n` +
      `${eventLocation ? `📍 ${eventLocation}\n` : ''}` +
      `\n¡Te esperamos!`;

    return this.send(to, message);
  }

  /**
   * Send activity approval notification via SMS
   */
  async sendActivityApproved(
    to: string,
    activityTitle: string,
    points: number
  ): Promise<MessageResult> {
    const message =
      `✅ ¡Actividad Aprobada!\n\n` +
      `${activityTitle}\n` +
      `Has ganado ${points} puntos.\n\n` +
      `¡Sigue así!`;

    return this.send(to, message);
  }

  /**
   * Send welcome message
   */
  async sendWelcome(to: string, userName: string, campaignName: string): Promise<MessageResult> {
    const message =
      `¡Bienvenido/a ${userName}!\n\n` +
      `Te has unido a ${campaignName}.\n` +
      `Comienza a participar en actividades y ganar puntos.\n\n` +
      `¡Mucho éxito!`;

    return this.send(to, message);
  }

  /**
   * Send RSVP confirmation
   */
  async sendRsvpConfirmation(
    to: string,
    eventTitle: string,
    eventDate: string
  ): Promise<MessageResult> {
    const message =
      `✅ Confirmación de Asistencia\n\n` +
      `Has confirmado tu asistencia a:\n` +
      `${eventTitle}\n` +
      `📅 ${eventDate}\n\n` +
      `Te enviaremos un recordatorio.`;

    return this.send(to, message);
  }

  /**
   * Get SMS delivery status
   */
  async getStatus(messageSid: string): Promise<any> {
    if (!this.client) {
      throw new Error('SMS service not configured');
    }

    try {
      const message = await this.client.messages(messageSid).fetch();
      return {
        sid: message.sid,
        status: message.status,
        to: message.to,
        from: message.from,
        dateSent: message.dateSent,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
      };
    } catch (error: any) {
      this.logger.error(`Failed to get SMS status: ${error?.message}`);
      throw error;
    }
  }
}
