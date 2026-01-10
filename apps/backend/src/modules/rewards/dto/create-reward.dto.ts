import { IsString, IsEnum, IsOptional, IsInt, Min, IsBoolean, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RewardType } from '@prisma/client';

export class CreateRewardDto {
  @ApiProperty({ description: 'Nombre del premio' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Descripción del premio' })
  @IsString()
  description: string;

  @ApiProperty({ enum: RewardType, description: 'Tipo de premio' })
  @IsEnum(RewardType)
  type: RewardType;

  @ApiPropertyOptional({ description: 'Costo en puntos (null para premios sin costo)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  pointsCost?: number;

  @ApiPropertyOptional({ description: 'Inventario disponible (null para ilimitado)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  inventory?: number;

  @ApiPropertyOptional({ description: 'URL de la imagen del premio' })
  @IsOptional()
  @IsUrl()
  image?: string;

  @ApiPropertyOptional({ description: 'Estado activo del premio', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
