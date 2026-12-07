import {
  Equals,
  IsEmail,
  IsIn,
  IsOptional,
  IsPhoneNumber,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export const REFERRAL_DOCUMENT_TYPES = ['CC', 'CE', 'TI', 'PEP', 'PPT', 'PA'] as const;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Registro público de un invitado a través del enlace personal de un activista. */
export class ReferralRegisterDto {
  @Transform(trim)
  @IsString({ message: 'El nombre es obligatorio' })
  @MinLength(3, { message: 'Escribe tu nombre completo (mínimo 3 caracteres)' })
  @MaxLength(100, { message: 'El nombre es demasiado largo (máximo 100 caracteres)' })
  fullName: string;

  @Transform(trim)
  @IsPhoneNumber('CO', { message: 'Escribe un número de celular colombiano válido' })
  phone: string;

  @Transform(trim)
  @IsOptional()
  @IsIn(REFERRAL_DOCUMENT_TYPES, { message: 'Tipo de documento no válido' })
  documentType?: string;

  @Transform(trim)
  @IsString({ message: 'El número de documento es obligatorio' })
  @Matches(/^[0-9A-Za-z]{5,20}$/, {
    message: 'El documento debe tener entre 5 y 20 caracteres, solo letras y números',
  })
  documentNumber: string;

  @Transform(trim)
  @IsOptional()
  @IsEmail({}, { message: 'Escribe un correo electrónico válido' })
  @MaxLength(120, { message: 'El correo es demasiado largo' })
  email?: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contraseña no puede superar 72 caracteres' })
  password: string;

  // Valor crudo: la conversión implícita convertiría la cadena "false" en true.
  @Transform(({ obj }) => obj.acceptsDataPolicy)
  @Equals(true, {
    message: 'Debes autorizar el tratamiento de tus datos personales para continuar',
  })
  acceptsDataPolicy: boolean;
}
