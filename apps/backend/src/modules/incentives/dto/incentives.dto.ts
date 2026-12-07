import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { IncentiveCategory } from '@prisma/client';

export class UpdateSettingsDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  /** Obligatorio (true) al habilitar el módulo. */
  @IsOptional()
  @IsBoolean()
  legalReviewConfirmed?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  monthlyCapCOP?: number;

  @IsOptional()
  @IsDateString()
  blackoutStart?: string | null;

  @IsOptional()
  @IsDateString()
  blackoutEnd?: string | null;
}

export class CreateTemplateDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(50)
  @MaxLength(30000)
  body: string;
}

export class AcceptAgreementDto {
  @IsString()
  templateId: string;

  @IsString()
  @MinLength(5)
  @MaxLength(150)
  fullName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(10)
  documentType: string;

  @IsString()
  @MinLength(5)
  @MaxLength(20)
  documentNumber: string;

  @IsBoolean()
  confirm: boolean;
}

export class RevokeAgreementDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class SetPaidWorkDto {
  @IsBoolean()
  isPaidWork: boolean;

  @IsInt()
  @Min(0)
  @Max(100000)
  workPoints: number;
}

export class CreateItemDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsEnum(IncentiveCategory)
  category: IncentiveCategory;

  @IsInt()
  @Min(1)
  @Max(100_000_000)
  unitValueCOP: number;

  @IsInt()
  @Min(1)
  @Max(1_000_000)
  workPointsCost: number;

  /** null o ausente = ilimitado. */
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateItemDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsEnum(IncentiveCategory)
  category?: IncentiveCategory;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  unitValueCOP?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  workPointsCost?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class RequestRedemptionDto {
  @IsString()
  itemId: string;
}

export class ReviewNoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class AdjustLedgerDto {
  @IsString()
  userId: string;

  @IsInt()
  @Min(-100000)
  @Max(100000)
  amount: number;

  @IsString()
  @MinLength(5)
  @MaxLength(500)
  note: string;
}
