import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsOptional, IsObject, IsEnum } from 'class-validator';
import { CampaignStatus } from '@prisma/client';

export class CreateCampaignDto {
  @ApiProperty({
    description: 'Organization ID',
    example: 'clxxx',
  })
  @IsString()
  organizationId: string;

  @ApiProperty({
    description: 'Campaign name',
    example: 'Campaña Municipal 2024',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Campaign start date',
    example: '2024-01-01T00:00:00Z',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'Campaign end date',
    example: '2024-12-31T23:59:59Z',
  })
  @IsDateString()
  endDate: string;

  @ApiProperty({
    description: 'Campaign status',
    enum: CampaignStatus,
    required: false,
    default: CampaignStatus.DRAFT,
  })
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @ApiProperty({
    description: 'Branding configuration',
    example: {
      logo: 'https://example.com/logo.png',
      primaryColor: '#1e40af',
      secondaryColor: '#3b82f6',
      domain: 'campaign.armaredes.com',
    },
    required: false,
  })
  @IsOptional()
  @IsObject()
  branding?: Record<string, any>;

  @ApiProperty({
    description: 'Campaign settings',
    required: false,
  })
  @IsOptional()
  @IsObject()
  settings?: Record<string, any>;
}
