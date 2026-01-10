import { IsEnum, IsOptional, IsString, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { InvitationChannel } from '@prisma/client';

export class CreateInvitationDto {
  @IsEnum(InvitationChannel)
  channel: InvitationChannel;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;
}

export class CreateWhatsAppInvitationDto {
  @IsOptional()
  @IsString()
  customMessage?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;
}
