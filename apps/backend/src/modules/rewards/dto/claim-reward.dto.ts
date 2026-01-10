import { IsUUID, IsNotEmpty, IsOptional, IsString, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ClaimRewardDto {
  @ApiProperty({
    description: 'ID del premio a reclamar',
    example: 'clxxx-reward-id',
  })
  @IsUUID()
  @IsNotEmpty()
  rewardId: string;

  @ApiPropertyOptional({
    description: 'Dirección de entrega (para premios físicos)',
    example: 'Calle 50 #45-23, Medellín, Antioquia',
  })
  @IsString()
  @IsOptional()
  deliveryAddress?: string;

  @ApiPropertyOptional({
    description: 'Notas adicionales para el reclamo',
    example: 'Prefiero talla M',
  })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({
    description: 'Metadata adicional',
    example: { size: 'M', color: 'blue' },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
