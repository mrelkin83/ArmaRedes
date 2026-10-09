import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { VotingCenterType, WitnessType, WitnessStatus } from '@prisma/client';

export class CreateVotingCenterDto {
  @ApiProperty({ description: 'Nombre del centro de votación' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Código DIVIPOL del centro' })
  @IsString()
  code: string;

  @ApiPropertyOptional({ enum: VotingCenterType, default: VotingCenterType.URBANO })
  @IsOptional()
  @IsEnum(VotingCenterType)
  type?: VotingCenterType;

  @ApiProperty({ description: 'Dirección' })
  @IsString()
  address: string;

  @ApiPropertyOptional({ description: 'Latitud' })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitud' })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiProperty({ description: 'Municipio' })
  @IsString()
  municipality: string;

  @ApiProperty({ description: 'Departamento' })
  @IsString()
  department: string;

  @ApiPropertyOptional({ description: 'Territorio asociado' })
  @IsOptional()
  @IsString()
  territoryId?: string;

  @ApiPropertyOptional({ description: 'Número de mesas', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  totalPosts?: number;

  @ApiPropertyOptional({ description: 'Potencial de votantes', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  totalVoters?: number;

  @ApiPropertyOptional({ description: 'Datos adicionales' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateVotingCenterDto extends PartialType(CreateVotingCenterDto) {}

export class VotingCenterFiltersDto {
  @ApiPropertyOptional({ enum: VotingCenterType })
  @IsOptional()
  @IsEnum(VotingCenterType)
  type?: VotingCenterType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  municipality?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  territoryId?: string;
}

export class CreateElectoralPostV2Dto {
  @ApiProperty({ description: 'Centro de votación al que pertenece la mesa' })
  @IsString()
  votingCenterId: string;

  @ApiProperty({ description: 'Número de mesa, p.ej. "001"' })
  @IsString()
  postNumber: string;

  @ApiPropertyOptional({ description: 'Potencial de votantes de la mesa', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  totalVoters?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateElectoralPostV2Dto extends PartialType(CreateElectoralPostV2Dto) {}

export class CreateWitnessV2Dto {
  @ApiProperty({ description: 'Usuario asignado como testigo' })
  @IsString()
  userId: string;

  @ApiProperty({ description: 'Centro de votación asignado' })
  @IsString()
  votingCenterId: string;

  @ApiPropertyOptional({ description: 'Mesa asignada (opcional para testigos móviles)' })
  @IsOptional()
  @IsString()
  electoralPostId?: string;

  @ApiPropertyOptional({ enum: WitnessType, default: WitnessType.MESA })
  @IsOptional()
  @IsEnum(WitnessType)
  type?: WitnessType;

  @ApiPropertyOptional({ enum: WitnessStatus, default: WitnessStatus.PENDIENTE })
  @IsOptional()
  @IsEnum(WitnessStatus)
  status?: WitnessStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  emergencyContact?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  emergencyPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateWitnessV2Dto extends PartialType(CreateWitnessV2Dto) {}

export class WitnessFiltersDto {
  @ApiPropertyOptional({ enum: WitnessType })
  @IsOptional()
  @IsEnum(WitnessType)
  type?: WitnessType;

  @ApiPropertyOptional({ enum: WitnessStatus })
  @IsOptional()
  @IsEnum(WitnessStatus)
  status?: WitnessStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  votingCenterId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;
}

export class WitnessCheckInV2Dto {
  @ApiProperty({ description: 'Mesa en la que se realiza el check-in' })
  @IsString()
  electoralPostId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class WitnessCheckOutV2Dto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  checkOutNotes?: string;
}

export class CreateElectoralResultV2Dto {
  @ApiProperty({ description: 'Mesa a la que corresponde el reporte' })
  @IsString()
  electoralPostId: string;

  @ApiProperty({ description: 'Total de votos depositados' })
  @IsInt()
  @Min(0)
  totalVotes: number;

  @ApiProperty({ description: 'Votos en blanco' })
  @IsInt()
  @Min(0)
  blankVotes: number;

  @ApiProperty({ description: 'Votos nulos' })
  @IsInt()
  @Min(0)
  nullVotes: number;

  @ApiPropertyOptional({ description: 'Tarjetas no marcadas', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  unmarkedBallots?: number;

  @ApiProperty({ description: 'Votos por candidato: { candidateId: votos }' })
  @IsObject()
  results: Record<string, number>;

  @ApiPropertyOptional({ description: 'URLs de fotos del E-14', type: [String] })
  @IsOptional()
  e14Photos?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateElectoralResultV2Dto extends PartialType(CreateElectoralResultV2Dto) {}

export class ElectoralResultFiltersDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  electoralPostId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  votingCenterId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  verified?: boolean;
}
