import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsNumber,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateActivityDto {
  @ApiProperty({
    description: 'ID del tipo de actividad',
    example: 'clxxx-activity-type-id',
  })
  @IsString()
  @IsNotEmpty()
  activityTypeId: string;

  @ApiPropertyOptional({
    description: 'ID del territorio donde se realizó la actividad',
    example: 'clxxx-territory-id',
  })
  // Los <select> envían "" para "sin territorio": se normaliza a undefined para
  // no violar la clave foránea activities_territoryId_fkey.
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsString()
  @IsOptional()
  territoryId?: string;

  @ApiProperty({
    description: 'Título de la actividad',
    example: 'Visita puerta a puerta en barrio San José',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({
    description: 'Descripción detallada de la actividad',
    example: 'Visité 15 casas en el barrio San José, hablé con los vecinos sobre la propuesta...',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Puntos personalizados (si difiere del tipo de actividad)',
    example: 10,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  points?: number;

  @ApiPropertyOptional({
    description: 'Evidencia de la actividad (URLs de fotos, videos, etc.)',
    example: {
      photos: ['https://example.com/photo1.jpg', 'https://example.com/photo2.jpg'],
      videos: ['https://example.com/video1.mp4'],
    },
  })
  @IsObject()
  @IsOptional()
  evidence?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Ubicación geográfica de la actividad',
    example: {
      lat: 6.2442,
      lng: -75.5812,
      address: 'Calle 50 #45-23, Medellín, Antioquia',
    },
  })
  @IsObject()
  @IsOptional()
  location?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Metadata adicional de la actividad',
    example: {
      participants: 15,
      duration: 120,
      notes: 'Excelente recepción por parte de la comunidad',
    },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Latitud GPS al registrar', example: 6.2442 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitud GPS al registrar', example: -75.5812 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({ description: 'Precisión del GPS en metros', example: 15 })
  @IsNumber()
  @Min(0)
  @Max(100000)
  @IsOptional()
  locationAccuracy?: number;
}
