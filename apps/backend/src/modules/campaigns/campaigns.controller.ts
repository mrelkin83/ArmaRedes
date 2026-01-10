import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto, UpdateCampaignDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { RolesGuard } from '@/common/guards/roles.guard';
import { ROLES } from '@/shared/constants/permissions';

@ApiTags('campaigns')
@Controller({ path: 'campaigns', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Post()
  @Roles(ROLES.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new campaign (SuperAdmin only)' })
  @ApiResponse({ status: 201, description: 'Campaign created successfully' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  create(@Body() createCampaignDto: CreateCampaignDto) {
    return this.campaignsService.create(createCampaignDto);
  }

  @Get()
  @Roles(ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN)
  @ApiOperation({ summary: 'Get all campaigns' })
  @ApiResponse({ status: 200, description: 'Campaigns retrieved successfully' })
  findAll(@Query('organizationId') organizationId?: string) {
    return this.campaignsService.findAll(organizationId);
  }

  @Get(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN)
  @ApiOperation({ summary: 'Get a campaign by ID' })
  @ApiResponse({ status: 200, description: 'Campaign retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  findOne(@Param('id') id: string) {
    return this.campaignsService.findOne(id);
  }

  @Get(':id/stats')
  @Roles(ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Get campaign statistics' })
  @ApiResponse({ status: 200, description: 'Stats retrieved successfully' })
  getStats(@Param('id') id: string) {
    return this.campaignsService.getStats(id);
  }

  @Patch(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.CAMPAIGN_ADMIN)
  @ApiOperation({ summary: 'Update a campaign' })
  @ApiResponse({ status: 200, description: 'Campaign updated successfully' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  update(@Param('id') id: string, @Body() updateCampaignDto: UpdateCampaignDto) {
    return this.campaignsService.update(id, updateCampaignDto);
  }

  @Delete(':id')
  @Roles(ROLES.SUPER_ADMIN)
  @ApiOperation({ summary: 'Archive a campaign (soft delete)' })
  @ApiResponse({ status: 200, description: 'Campaign archived successfully' })
  remove(@Param('id') id: string) {
    return this.campaignsService.remove(id);
  }

  @Delete(':id/hard')
  @Roles(ROLES.SUPER_ADMIN)
  @ApiOperation({ summary: 'Permanently delete a campaign and its data (DANGEROUS!)' })
  @ApiResponse({ status: 200, description: 'Campaign deleted permanently' })
  hardDelete(@Param('id') id: string) {
    return this.campaignsService.hardDelete(id);
  }
}
