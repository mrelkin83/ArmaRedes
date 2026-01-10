import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsPhoneNumber,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({
    description: 'User email',
    example: 'user@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Phone number',
    example: '+573001234567',
  })
  @IsPhoneNumber('CO')
  phone: string;

  @ApiProperty({
    description: 'User password',
    example: 'SecurePassword123!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    description: 'Full name',
    example: 'Juan Pérez',
  })
  @IsString()
  fullName: string;

  @ApiProperty({
    description: 'Document type',
    example: 'CC',
  })
  @IsString()
  documentType: string;

  @ApiProperty({
    description: 'Document number',
    example: '1234567890',
  })
  @IsString()
  documentNumber: string;

  @ApiProperty({
    description: 'User role',
    enum: Role,
    example: Role.ACTIVISTA,
  })
  @IsEnum(Role)
  role: Role;

  @ApiProperty({
    description: 'ID of the user who recruited this user',
    required: false,
  })
  @IsOptional()
  @IsString()
  recruitedBy?: string;

  @ApiProperty({
    description: '🔴 CONTRATO TÉCNICO: Token de invitación genealógica (WhatsApp)',
    required: false,
    example: 'abc123xyz456...',
  })
  @IsOptional()
  @IsString()
  invitationToken?: string;

  @ApiProperty({
    description: 'Campaign ID',
    example: 'clxxxx',
  })
  @IsString()
  campaignId: string;
}
