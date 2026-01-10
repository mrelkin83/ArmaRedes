import { IsOptional, IsString, IsEnum, IsUUID, IsDateString, IsInt, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum ActivityStatusFilter {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  IN_REVIEW = 'IN_REVIEW',
}

export class ActivityFiltersDto {
  @ApiPropertyOptional({
    description: 'Filtrar por estado',
    enum: ActivityStatusFilter,
  })
  @IsEnum(ActivityStatusFilter)
  @IsOptional()
  status?: ActivityStatusFilter;

  @ApiPropertyOptional({
    description: 'Filtrar por ID de tipo de actividad',
  })
  @IsUUID()
  @IsOptional()
  activityTypeId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por ID de usuario',
  })
  @IsUUID()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por ID de territorio',
  })
  @IsUUID()
  @IsOptional()
  territoryId?: string;

  @ApiPropertyOptional({
    description: 'Fecha desde (ISO 8601)',
    example: '2024-01-01T00:00:00Z',
  })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({
    description: 'Fecha hasta (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({
    description: 'Búsqueda de texto en título y descripción',
    example: 'puerta a puerta',
  })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: 'Número de página',
    minimum: 1,
    default: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Elementos por página',
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 20;
}
