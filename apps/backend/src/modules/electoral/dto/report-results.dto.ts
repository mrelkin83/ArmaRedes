import { IsString, IsNumber, IsArray, IsOptional, IsObject, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CandidateResult {
  @ApiProperty({ description: 'Nombre del candidato o lista' })
  @IsString()
  candidate: string;

  @ApiProperty({ description: 'Votos recibidos' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  votes: number;

  @ApiPropertyOptional({ description: 'Partido o movimiento' })
  @IsOptional()
  @IsString()
  party?: string;
}

export class ReportResultsDto {
  @ApiProperty({ description: 'ID del puesto electoral' })
  @IsString()
  electoralPostId: string;

  @ApiProperty({ description: 'Total de votos emitidos' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  totalVotes: number;

  @ApiProperty({ description: 'Votos en blanco' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  blankVotes: number;

  @ApiProperty({ description: 'Votos nulos' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  nullVotes: number;

  @ApiProperty({ description: 'Tarjetas no marcadas' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unmarkedBallots: number;

  @ApiProperty({ description: 'Resultados por candidato', type: [CandidateResult] })
  @IsArray()
  @Type(() => CandidateResult)
  results: CandidateResult[];

  @ApiPropertyOptional({ description: 'URLs de fotos del E14 (actas)' })
  @IsOptional()
  @IsArray()
  e14Photos?: string[];

  @ApiPropertyOptional({ description: 'Observaciones' })
  @IsOptional()
  @IsString()
  observations?: string;

  @ApiPropertyOptional({ description: 'Metadatos adicionales' })
  @IsOptional()
  @IsObject()
  metadata?: any;
}
