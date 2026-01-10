import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as sgMail from '@sendgrid/mail';
import { MessageResult, EmailTemplate } from './interfaces/message.interface';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly fromEmail: string;
  private readonly fromName: string;
  private readonly enabled: boolean;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('SENDGRID_API_KEY', '');
    this.fromEmail = this.configService.get<string>('SENDGRID_FROM_EMAIL', 'noreply@armaredes.com');
    this.fromName = this.configService.get<string>('SENDGRID_FROM_NAME', 'ArmaRedes');
    this.enabled = this.configService.get<boolean>('EMAIL_ENABLED', false);

    if (this.enabled && apiKey) {
      sgMail.setApiKey(apiKey);
      this.logger.log('SendGrid email service initialized');
    } else {
      this.logger.warn('Email service disabled or not configured');
    }
  }

  /**
   * Send email using template
   */
  async sendTemplate(
    to: string,
    templateId: string,
    dynamicTemplateData: Record<string, any>,
    subject?: string,
  ): Promise<MessageResult> {
    if (!this.enabled) {
      this.logger.warn('Email is disabled, skipping message');
      return { success: false, error: 'Email disabled', provider: 'email' };
    }

    try {
      const msg = {
        to,
        from: {
          email: this.fromEmail,
          name: this.fromName,
        },
        templateId,
        dynamicTemplateData,
        ...(subject && { subject }),
      };

      const [response] = await sgMail.send(msg);

      this.logger.log(`Email sent to ${to}, ID: ${response.headers['x-message-id']}`);

      return {
        success: true,
        messageId: response.headers['x-message-id'],
        provider: 'email',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send email: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'email',
      };
    }
  }

  /**
   * Send plain text email
   */
  async send(to: string, subject: string, text: string, html?: string): Promise<MessageResult> {
    if (!this.enabled) {
      this.logger.warn('Email is disabled, skipping message');
      return { success: false, error: 'Email disabled', provider: 'email' };
    }

    try {
      const msg = {
        to,
        from: {
          email: this.fromEmail,
          name: this.fromName,
        },
        subject,
        text,
        ...(html && { html }),
      };

      const [response] = await sgMail.send(msg);

      this.logger.log(`Email sent to ${to}, ID: ${response.headers['x-message-id']}`);

      return {
        success: true,
        messageId: response.headers['x-message-id'],
        provider: 'email',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send email: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'email',
      };
    }
  }

  /**
   * Send welcome email
   */
  async sendWelcome(to: string, userName: string, campaignName: string): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-welcome-template-id', {
      userName,
      campaignName,
      loginUrl: `${this.configService.get('FRONTEND_URL')}/login`,
    });
  }

  /**
   * Send event reminder email
   */
  async sendEventReminder(
    to: string,
    eventTitle: string,
    eventDate: string,
    eventLocation?: string,
    eventDescription?: string,
  ): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-event-reminder-template-id', {
      eventTitle,
      eventDate,
      eventLocation: eventLocation || 'Por confirmar',
      eventDescription: eventDescription || '',
      eventUrl: `${this.configService.get('FRONTEND_URL')}/eventos`,
    });
  }

  /**
   * Send activity approval notification
   */
  async sendActivityApproved(
    to: string,
    userName: string,
    activityTitle: string,
    points: number,
  ): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-activity-approved-template-id', {
      userName,
      activityTitle,
      points,
      activitiesUrl: `${this.configService.get('FRONTEND_URL')}/actividades`,
    });
  }

  /**
   * Send activity rejection notification
   */
  async sendActivityRejected(
    to: string,
    userName: string,
    activityTitle: string,
    reason: string,
  ): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-activity-rejected-template-id', {
      userName,
      activityTitle,
      reason,
      activitiesUrl: `${this.configService.get('FRONTEND_URL')}/actividades`,
    });
  }

  /**
   * Send badge earned notification
   */
  async sendBadgeEarned(
    to: string,
    userName: string,
    badgeName: string,
    badgeDescription: string,
    badgeImageUrl?: string,
  ): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-badge-earned-template-id', {
      userName,
      badgeName,
      badgeDescription,
      badgeImageUrl: badgeImageUrl || '',
      gamificationUrl: `${this.configService.get('FRONTEND_URL')}/gamificacion`,
    });
  }

  /**
   * Send rank up notification
   */
  async sendRankUp(
    to: string,
    userName: string,
    newRank: string,
    previousRank: string,
  ): Promise<MessageResult> {
    return this.sendTemplate(to, 'd-rank-up-template-id', {
      userName,
      newRank,
      previousRank,
      gamificationUrl: `${this.configService.get('FRONTEND_URL')}/gamificacion`,
    });
  }

  /**
   * Send password reset email
   */
  async sendPasswordReset(to: string, userName: string, resetToken: string): Promise<MessageResult> {
    const resetUrl = `${this.configService.get('FRONTEND_URL')}/reset-password?token=${resetToken}`;

    return this.sendTemplate(to, 'd-password-reset-template-id', {
      userName,
      resetUrl,
      expiryHours: 24,
    });
  }

  /**
   * Send bulk emails (max 1000 recipients)
   */
  async sendBulk(
    recipients: string[],
    subject: string,
    text: string,
    html?: string,
  ): Promise<MessageResult[]> {
    if (!this.enabled) {
      this.logger.warn('Email is disabled, skipping bulk send');
      return recipients.map(() => ({
        success: false,
        error: 'Email disabled',
        provider: 'email' as const,
      }));
    }

    const results: MessageResult[] = [];
    const batchSize = 1000;

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);

      try {
        const msg = {
          to: batch,
          from: {
            email: this.fromEmail,
            name: this.fromName,
          },
          subject,
          text,
          ...(html && { html }),
        };

        await sgMail.send(msg);

        batch.forEach(() => {
          results.push({
            success: true,
            provider: 'email',
          });
        });

        this.logger.log(`Bulk email sent to ${batch.length} recipients`);
      } catch (error: any) {
        this.logger.error(`Failed to send bulk email: ${error?.message}`);

        batch.forEach(() => {
          results.push({
            success: false,
            error: error?.message || 'Unknown error',
            provider: 'email',
          });
        });
      }
    }

    return results;
  }
}
