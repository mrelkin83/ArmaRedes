import { IsEnum, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReactionType } from '@prisma/client';

export class ToggleReactionDto {
  @ApiProperty({ enum: ReactionType })
  @IsEnum(ReactionType)
  type: ReactionType;
}

export class CreateAnnouncementDto {
  @ApiProperty({ minLength: 1, maxLength: 500 })
  @IsString()
  @Length(1, 500)
  text: string;

  @ApiPropertyOptional({ description: 'Horas que el anuncio queda fijado arriba (0-72)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(72)
  pinHours?: number;
}
