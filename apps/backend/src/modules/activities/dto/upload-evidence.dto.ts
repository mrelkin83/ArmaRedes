import { IsDateString, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

// Los campos multipart llegan como texto: "" se trata como ausente y el resto se convierte a número.
const toOptionalNumber = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

export class UploadEvidenceDto {
  @ApiPropertyOptional({ description: 'Latitud al capturar', example: 6.2442 })
  @Transform(toOptionalNumber)
  @IsNumber()
  @Min(-90)
  @Max(90)
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitud al capturar', example: -75.5812 })
  @Transform(toOptionalNumber)
  @IsNumber()
  @Min(-180)
  @Max(180)
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({ description: 'Precisión del GPS en metros', example: 12 })
  @Transform(toOptionalNumber)
  @IsNumber()
  @Min(0)
  @Max(100000)
  @IsOptional()
  accuracy?: number;

  @ApiPropertyOptional({ description: 'Fecha/hora de captura según el dispositivo (ISO 8601)' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsDateString()
  @IsOptional()
  capturedAt?: string;
}
