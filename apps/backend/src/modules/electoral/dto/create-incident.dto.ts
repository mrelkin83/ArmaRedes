import { IsString, IsEnum, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum IncidentType {
  IRREGULARITY = 'IRREGULARITY',
  VIOLENCE = 'VIOLENCE',
  FRAUD = 'FRAUD',
  OTHER = 'OTHER',
}

export enum IncidentSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export class CreateIncidentDto {
  @ApiProperty({ description: 'ID de la casilla' })
  @IsString()
  electoralPostId: string;

  @ApiProperty({ enum: IncidentType, description: 'Tipo de incidente' })
  @IsEnum(IncidentType)
  type: IncidentType;

  @ApiProperty({ enum: IncidentSeverity, description: 'Severidad' })
  @IsEnum(IncidentSeverity)
  severity: IncidentSeverity;

  @ApiProperty({ description: 'Descripción del incidente' })
  @IsString()
  description: string;

  @ApiPropertyOptional({ description: 'URLs de evidencias', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  evidence?: string[];
}
