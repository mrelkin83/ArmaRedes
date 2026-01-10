import { IsOptional, IsString, IsDateString, IsEnum, IsArray } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export enum ReportType {
  ACTIVITIES = 'ACTIVITIES',
  USERS = 'USERS',
  TERRITORIES = 'TERRITORIES',
  GAMIFICATION = 'GAMIFICATION',
  RECRUITMENT = 'RECRUITMENT',
}

export enum ReportFormat {
  PDF = 'PDF',
  EXCEL = 'EXCEL',
  CSV = 'CSV',
  JSON = 'JSON',
}

export class ReportFiltersDto {
  @ApiPropertyOptional({
    description: 'Tipo de reporte',
    enum: ReportType,
  })
  @IsOptional()
  @IsEnum(ReportType)
  type?: ReportType;

  @ApiPropertyOptional({
    description: 'Formato de exportación',
    enum: ReportFormat,
    default: ReportFormat.PDF,
  })
  @IsOptional()
  @IsEnum(ReportFormat)
  format?: ReportFormat = ReportFormat.PDF;

  @ApiPropertyOptional({
    description: 'Fecha desde (formato ISO 8601)',
    example: '2025-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({
    description: 'Fecha hasta (formato ISO 8601)',
    example: '2025-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'ID del territorio para filtrar' })
  @IsOptional()
  @IsString()
  territoryId?: string;

  @ApiPropertyOptional({
    description: 'Rol del usuario para filtrar',
    enum: Role,
  })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({
    description: 'IDs de usuarios específicos',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userIds?: string[];

  @ApiPropertyOptional({
    description: 'Incluir datos detallados',
    default: false,
  })
  @IsOptional()
  includeDetails?: boolean;

  @ApiPropertyOptional({
    description: 'Agrupar por campo',
    example: 'territory',
  })
  @IsOptional()
  @IsString()
  groupBy?: string;
}
