import { IsString, IsNumber, IsDecimal } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUsageDto {
  @ApiProperty({ description: 'ID de la campaña' })
  @IsString()
  campaignId: string;

  @ApiProperty({ description: 'Mes en formato YYYY-MM' })
  @IsString()
  month: string;

  @ApiProperty({ description: 'Número de usuarios activos' })
  @IsNumber()
  activeUsers: number;

  @ApiProperty({ description: 'Monto a cobrar' })
  @IsNumber()
  amount: number;
}
