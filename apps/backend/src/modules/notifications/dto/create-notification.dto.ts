import { IsString, IsEnum, IsOptional, IsObject, IsArray } from 'class-validator';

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

export class CreateNotificationDto {
  @IsString()
  userId: string;

  @IsEnum(NotificationType)
  type: NotificationType;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  @IsEnum(NotificationChannel, { each: true })
  channels?: NotificationChannel[];

  @IsOptional()
  @IsObject()
  data?: Record<string, any>;

  @IsOptional()
  @IsString()
  actionUrl?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}
