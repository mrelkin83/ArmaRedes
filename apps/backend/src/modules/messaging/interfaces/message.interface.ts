export interface Message {
  to: string;
  subject?: string;
  body: string;
  templateId?: string;
  templateData?: Record<string, any>;
  from?: string;
  metadata?: Record<string, any>;
}

export interface MessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
  provider: 'whatsapp' | 'sms' | 'email' | 'push';
}

export interface WhatsAppTemplate {
  name: string;
  language: string;
  components: WhatsAppComponent[];
}

export interface WhatsAppComponent {
  type: 'header' | 'body' | 'button';
  parameters?: WhatsAppParameter[];
}

export interface WhatsAppParameter {
  type: 'text' | 'image' | 'document';
  text?: string;
  image?: { link: string };
  document?: { link: string; filename: string };
}

export interface EmailTemplate {
  templateId: string;
  dynamicTemplateData: Record<string, any>;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  imageUrl?: string;
  actionUrl?: string;
}
