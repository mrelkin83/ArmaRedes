import { IsOptional, IsString, IsDateString, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class AnalyticsFiltersDto {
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

  @ApiPropertyOptional({ description: 'ID del usuario para filtrar' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({
    description: 'Rol del usuario para filtrar',
    enum: Role,
  })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({
    description: 'Período de comparación (días)',
    example: 30,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  comparePeriod?: number;

  @ApiPropertyOptional({
    description: 'Número máximo de resultados (listados y leaderboard)',
    example: 10,
    default: 50,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
