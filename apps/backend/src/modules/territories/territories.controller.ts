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
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TerritoriesService } from './territories.service';
import { ColombiaDataService } from './colombia-data.service';
import { CreateTerritoryDto, UpdateTerritoryDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { ROLES } from '@/shared/constants/permissions';
import { TerritoryType } from '@prisma/client';

@ApiTags('territories')
@Controller({ path: 'campaigns/:campaignId/territories', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@ApiBearerAuth()
export class TerritoriesController {
  constructor(
    private readonly territoriesService: TerritoriesService,
    private readonly colombiaDataService: ColombiaDataService,
  ) {}

  @Post()
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Create a new territory' })
  @ApiResponse({ status: 201, description: 'Territory created successfully' })
  create(
    @Param('campaignId') campaignId: string,
    @Body() createTerritoryDto: CreateTerritoryDto,
  ) {
    return this.territoriesService.create(campaignId, createTerritoryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all territories' })
  @ApiQuery({ name: 'type', required: false, enum: TerritoryType })
  @ApiQuery({ name: 'parentId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200, description: 'Territories retrieved successfully' })
  findAll(
    @Param('campaignId') campaignId: string,
    @Query('type') type?: TerritoryType,
    @Query('parentId') parentId?: string,
    @Query('search') search?: string,
  ) {
    return this.territoriesService.findAll(campaignId, {
      type,
      parentId,
      search,
    });
  }

  @Get('tree')
  @ApiOperation({ summary: 'Get territory hierarchy tree' })
  @ApiQuery({ name: 'rootId', required: false, description: 'Root territory ID (optional)' })
  @ApiResponse({ status: 200, description: 'Territory tree retrieved successfully' })
  getHierarchyTree(
    @Param('campaignId') campaignId: string,
    @Query('rootId') rootId?: string,
  ) {
    return this.territoriesService.getHierarchyTree(campaignId, rootId);
  }

  // Debe declararse antes que ':id': si no, la ruta literal 'import/stats'
  // la captura el parámetro y devuelve 404.
  @Get('import/stats')
  @ApiOperation({ summary: 'Get import statistics' })
  @ApiResponse({ status: 200, description: 'Import stats retrieved successfully' })
  getImportStats(@Param('campaignId') campaignId: string) {
    return this.colombiaDataService.getImportStats(campaignId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a territory by ID' })
  @ApiResponse({ status: 200, description: 'Territory retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Territory not found' })
  findOne(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.territoriesService.findOne(campaignId, id);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Get territory statistics' })
  @ApiResponse({ status: 200, description: 'Territory stats retrieved successfully' })
  getTerritoryStats(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
  ) {
    return this.territoriesService.getTerritoryStats(campaignId, id);
  }

  @Patch(':id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Update a territory' })
  @ApiResponse({ status: 200, description: 'Territory updated successfully' })
  @ApiResponse({ status: 404, description: 'Territory not found' })
  update(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() updateTerritoryDto: UpdateTerritoryDto,
  ) {
    return this.territoriesService.update(campaignId, id, updateTerritoryDto);
  }

  @Delete(':id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Delete a territory' })
  @ApiResponse({ status: 200, description: 'Territory deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete territory with children or users' })
  remove(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.territoriesService.remove(campaignId, id);
  }

  @Post('import/colombia')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({
    summary: 'Import Colombian departments and municipalities from API Colombia',
    description: 'Imports departments and municipalities from https://api-colombia.com with additional metadata (population, surface, description). Requires internet connection.'
  })
  @ApiResponse({
    status: 201,
    description: 'Territories imported successfully',
    schema: {
      example: {
        departmentsCreated: 32,
        municipalitiesCreated: 1120,
        message: 'Import completed successfully'
      }
    }
  })
  async importColombianTerritories(@Param('campaignId') campaignId: string) {
    return this.colombiaDataService.importColombianTerritories(campaignId);
  }

}
