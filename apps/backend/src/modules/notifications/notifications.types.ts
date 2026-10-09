/**
 * Notification types and channels
 * Re-exported from DTOs for convenience
 */

import { NotificationType as NT, NotificationChannel as NC } from './dto/create-notification.dto';

export type NotificationType = NT;
export type NotificationChannel = NC;
export {
  NotificationType as NotificationTypeEnum,
  NotificationChannel as NotificationChannelEnum,
} from './dto/create-notification.dto';

// Additional notification-related types can be added here
export interface NotificationPreferences {
  channels: NC[];
  enabled: boolean;
}

export interface NotificationMetadata {
  sentAt?: Date;
  readAt?: Date;
  deliveryStatus?: 'pending' | 'sent' | 'delivered' | 'failed';
  error?: string;
}
