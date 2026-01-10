import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWitnessDto {
  @ApiProperty({ description: 'ID del usuario testigo' })
  @IsString()
  userId: string;

  @ApiProperty({ description: 'ID de la casilla' })
  @IsString()
  electoralPostId: string;

  @ApiPropertyOptional({ description: 'Notas' })
  @IsOptional()
  @IsString()
  notes?: string;
}
