import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ApprovalAction {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
}

export class ApproveActivityDto {
  @ApiProperty({
    description: 'Acción a realizar',
    enum: ApprovalAction,
    example: ApprovalAction.APPROVE,
  })
  @IsEnum(ApprovalAction)
  action: ApprovalAction;

  @ApiPropertyOptional({
    description: 'Razón del rechazo (requerido si action = REJECT)',
    example: 'La evidencia proporcionada no es suficiente',
  })
  @IsString()
  @IsOptional()
  rejectionReason?: string;
}
