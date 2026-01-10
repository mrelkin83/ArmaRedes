import { IsBoolean, IsOptional, IsObject } from 'class-validator';

export class UpdateNotificationPreferencesDto {
  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  whatsappEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  smsEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  pushEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  activityNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  gamificationNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  eventNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  rewardNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  systemNotifications?: boolean;

  @IsOptional()
  @IsObject()
  customSettings?: Record<string, any>;
}
