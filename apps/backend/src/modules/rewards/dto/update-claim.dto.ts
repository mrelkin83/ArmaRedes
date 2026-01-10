import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ClaimStatus } from '@prisma/client';

export class UpdateClaimDto {
  @ApiProperty({ enum: ClaimStatus, description: 'Nuevo estado del reclamo' })
  @IsEnum(ClaimStatus)
  status: ClaimStatus;
}
