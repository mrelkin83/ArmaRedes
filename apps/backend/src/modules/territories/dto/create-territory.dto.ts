import { IsString, IsNotEmpty, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TerritoryType } from '@prisma/client';

export class CreateTerritoryDto {
  @ApiProperty({ enum: TerritoryType, description: 'Tipo de territorio' })
  @IsEnum(TerritoryType)
  @IsNotEmpty()
  type: TerritoryType;

  @ApiProperty({ description: 'Nombre del territorio' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Código DANE del territorio' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ description: 'ID del territorio padre' })
  @IsString()
  @IsOptional()
  parentId?: string;

  @ApiPropertyOptional({ description: 'Polígono GeoJSON del territorio' })
  @IsObject()
  @IsOptional()
  polygon?: any;
}
