import { createHmac, timingSafeEqual } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Message, MessageResult, WhatsAppTemplate } from './interfaces/message.interface';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly apiUrl: string;
  private readonly phoneNumberId: string;
  private readonly accessToken: string;
  private readonly enabled: boolean;

  constructor(private configService: ConfigService) {
    this.apiUrl = this.configService.get<string>('WHATSAPP_API_URL', 'https://graph.facebook.com/v18.0');
    this.phoneNumberId = this.configService.get<string>('WHATSAPP_PHONE_NUMBER_ID', '');
    this.accessToken = this.configService.get<string>('WHATSAPP_ACCESS_TOKEN', '');
    this.enabled = this.configService.get<boolean>('WHATSAPP_ENABLED', false);
  }

  /**
   * Send a WhatsApp message using a template
   */
  async sendTemplate(to: string, template: WhatsAppTemplate): Promise<MessageResult> {
    if (!this.enabled) {
      this.logger.warn('WhatsApp is disabled, skipping message');
      return { success: false, error: 'WhatsApp disabled', provider: 'whatsapp' };
    }

    if (!this.phoneNumberId || !this.accessToken) {
      this.logger.error('WhatsApp credentials not configured');
      return { success: false, error: 'WhatsApp not configured', provider: 'whatsapp' };
    }

    try {
      // Format phone number (remove + and spaces)
      const formattedPhone = to.replace(/\+/g, '').replace(/\s/g, '');

      const payload = {
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'template',
        template: {
          name: template.name,
          language: {
            code: template.language,
          },
          components: template.components,
        },
      };

      const response = await fetch(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json() as any;

      if (!response.ok) {
        this.logger.error(`WhatsApp API error: ${JSON.stringify(data)}`);
        return {
          success: false,
          error: data.error?.message || 'WhatsApp API error',
          provider: 'whatsapp',
        };
      }

      this.logger.log(`WhatsApp message sent to ${to}, ID: ${data.messages[0].id}`);

      return {
        success: true,
        messageId: data.messages[0].id,
        provider: 'whatsapp',
      };
    } catch (error: any) {
      this.logger.error(`Failed to send WhatsApp message: ${error?.message}`);
      return {
        success: false,
        error: error?.message || 'Unknown error',
        provider: 'whatsapp',
      };
    }
  }

  /**
   * Send a simple text message (requires approved template)
   */
  async sendText(to: string, message: string): Promise<MessageResult> {
    // For WhatsApp Business API, we need to use templates
    // This is a simplified version that uses a generic text template
    return this.sendTemplate(to, {
      name: 'generic_text_message',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: message,
            },
          ],
        },
      ],
    });
  }

  /**
   * Send event reminder via WhatsApp
   */
  async sendEventReminder(to: string, eventTitle: string, eventDate: string, eventLocation?: string): Promise<MessageResult> {
    return this.sendTemplate(to, {
      name: 'event_reminder',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: eventTitle },
            { type: 'text', text: eventDate },
            { type: 'text', text: eventLocation || 'Por confirmar' },
          ],
        },
      ],
    });
  }

  /**
   * Send activity approval notification
   */
  async sendActivityApproved(to: string, activityTitle: string, points: number): Promise<MessageResult> {
    return this.sendTemplate(to, {
      name: 'activity_approved',
      language: 'es',
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: activityTitle },
            { type: 'text', text: points.toString() },
          ],
        },
      ],
    });
  }

  /**
   * Verifica la firma `X-Hub-Signature-256` de un webhook entrante.
   *
   * Antes devolvía `true` siempre, de modo que cualquiera podía suplantar a
   * Meta y enviar eventos falsos al sistema.
   *
   * @param signature Cabecera recibida, con formato `sha256=<hex>`.
   * @param body Cuerpo crudo de la petición (sin re-serializar).
   */
  verifyWebhookSignature(signature: string, body: string): boolean {
    const appSecret = this.configService.get<string>('WHATSAPP_APP_SECRET', '');

    if (!appSecret) {
      this.logger.error(
        'WHATSAPP_APP_SECRET no configurado: se rechaza el webhook.',
      );
      return false;
    }

    if (!signature || !body) {
      return false;
    }

    const expected =
      'sha256=' +
      createHmac('sha256', appSecret).update(body, 'utf8').digest('hex');

    const received = Buffer.from(signature);
    const computed = Buffer.from(expected);

    // Longitudes distintas harían fallar timingSafeEqual con una excepción.
    if (received.length !== computed.length) {
      return false;
    }

    return timingSafeEqual(received, computed);
  }
}
