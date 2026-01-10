export enum NotificationType {
  ACTIVITY_APPROVED = 'ACTIVITY_APPROVED',
  ACTIVITY_REJECTED = 'ACTIVITY_REJECTED',
  POINTS_EARNED = 'POINTS_EARNED',
  BADGE_EARNED = 'BADGE_EARNED',
  RANK_UP = 'RANK_UP',
  EVENT_REMINDER = 'EVENT_REMINDER',
  EVENT_CREATED = 'EVENT_CREATED',
  EVENT_UPDATED = 'EVENT_UPDATED',
  REWARD_AVAILABLE = 'REWARD_AVAILABLE',
  REWARD_CLAIMED = 'REWARD_CLAIMED',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
  CUSTOM = 'CUSTOM',
}

export enum NotificationChannel {
  IN_APP = 'IN_APP',
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
  SMS = 'SMS',
  PUSH = 'PUSH',
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  channels: NotificationChannel[];
  data?: Record<string, any>;
  actionUrl?: string;
  imageUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  id: string;
  userId: string;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  activityNotifications: boolean;
  gamificationNotifications: boolean;
  eventNotifications: boolean;
  rewardNotifications: boolean;
  systemNotifications: boolean;
  customSettings?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListParams {
  isRead?: boolean;
  type?: string;
  limit?: number;
  offset?: number;
}
