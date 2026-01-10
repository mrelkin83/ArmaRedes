import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddRecruitDto {
  @ApiProperty({ description: 'ID del usuario reclutador' })
  @IsString()
  recruiterId: string;

  @ApiProperty({ description: 'ID del usuario reclutado' })
  @IsString()
  recruitedId: string;
}
