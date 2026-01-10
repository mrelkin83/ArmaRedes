import { IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdatePaymentDto {
  @ApiProperty({ description: 'Estado del pago' })
  @IsBoolean()
  paid: boolean;
}
