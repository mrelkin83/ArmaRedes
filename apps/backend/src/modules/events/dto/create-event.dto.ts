import { IsString, IsDate, IsOptional, IsInt, IsEnum, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum EventType {
  RALLY = 'RALLY',
  MEETING = 'MEETING',
  TRAINING = 'TRAINING',
  DOOR_TO_DOOR = 'DOOR_TO_DOOR',
  PHONE_BANK = 'PHONE_BANK',
  FUNDRAISER = 'FUNDRAISER',
  VOLUNTEER = 'VOLUNTEER',
  OTHER = 'OTHER',
}

export class CreateEventDto {
  @ApiProperty({ description: 'Título del evento' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Descripción del evento' })
  @IsString()
  description: string;

  @ApiProperty({ enum: EventType, description: 'Tipo de evento' })
  @IsEnum(EventType)
  type: EventType;

  @ApiProperty({ description: 'Fecha y hora de inicio' })
  @Type(() => Date)
  @IsDate()
  startDate: Date;

  @ApiProperty({ description: 'Fecha y hora de finalización' })
  @Type(() => Date)
  @IsDate()
  endDate: Date;

  @ApiPropertyOptional({ description: 'Ubicación del evento' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ description: 'Dirección física' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Latitud' })
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitud' })
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({ description: 'ID del territorio' })
  @IsOptional()
  @IsString()
  territoryId?: string;

  @ApiPropertyOptional({ description: 'Capacidad máxima' })
  @IsOptional()
  @IsInt()
  maxAttendees?: number;

  @ApiPropertyOptional({ description: 'Requiere confirmación' })
  @IsOptional()
  @IsBoolean()
  requiresRsvp?: boolean;

  @ApiPropertyOptional({ description: 'URL de la imagen' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'IDs de usuarios organizadores' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  organizerIds?: string[];

  @ApiPropertyOptional({ description: 'Metadatos adicionales' })
  @IsOptional()
  metadata?: any;
}
