import { IsString, IsDate, IsEnum, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum ReminderType {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH',
}

export enum ReminderTiming {
  ONE_HOUR_BEFORE = 'ONE_HOUR_BEFORE',
  THREE_HOURS_BEFORE = 'THREE_HOURS_BEFORE',
  ONE_DAY_BEFORE = 'ONE_DAY_BEFORE',
  THREE_DAYS_BEFORE = 'THREE_DAYS_BEFORE',
  ONE_WEEK_BEFORE = 'ONE_WEEK_BEFORE',
  CUSTOM = 'CUSTOM',
}

export class CreateReminderDto {
  @ApiProperty({ description: 'ID del evento' })
  @IsString()
  eventId: string;

  @ApiProperty({ enum: ReminderType, description: 'Tipo de recordatorio' })
  @IsEnum(ReminderType)
  type: ReminderType;

  @ApiProperty({ enum: ReminderTiming, description: 'Timing del recordatorio' })
  @IsEnum(ReminderTiming)
  timing: ReminderTiming;

  @ApiProperty({ description: 'Minutos antes del evento (para CUSTOM)', required: false })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  minutesBefore?: number;
}
