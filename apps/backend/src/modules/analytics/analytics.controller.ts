import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { AnalyticsFiltersDto } from './dto';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('campaigns/:campaignId/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Obtener resumen general de la campaña' })
  @ApiResponse({ status: 200, description: 'Resumen de métricas' })
  getCampaignOverview(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getCampaignOverview(campaignId, filters);
  }

  @Get('users')
  @ApiOperation({ summary: 'Estadísticas de usuarios' })
  @ApiResponse({ status: 200, description: 'Estadísticas de usuarios' })
  getUserStats(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getUserStats(campaignId, filters);
  }

  @Get('activities')
  @ApiOperation({ summary: 'Estadísticas de actividades' })
  @ApiResponse({ status: 200, description: 'Estadísticas de actividades' })
  getActivityStats(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getActivityStats(campaignId, filters);
  }

  @Get('recruitment')
  @ApiOperation({ summary: 'Estadísticas de reclutamiento' })
  @ApiResponse({ status: 200, description: 'Estadísticas de reclutamiento' })
  getRecruitmentStats(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getRecruitmentStats(campaignId, filters);
  }

  @Get('territories')
  @ApiOperation({ summary: 'Estadísticas por territorio' })
  @ApiResponse({ status: 200, description: 'Estadísticas de territorios' })
  getTerritoryStats(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getTerritoryStats(campaignId, filters);
  }

  @Get('timeline/users')
  @ApiOperation({ summary: 'Crecimiento de usuarios en el tiempo' })
  @ApiResponse({ status: 200, description: 'Timeline de crecimiento de usuarios' })
  getUserGrowthTimeline(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getUserGrowthTimeline(campaignId, filters);
  }

  @Get('timeline/activities')
  @ApiOperation({ summary: 'Actividades en el tiempo' })
  @ApiResponse({ status: 200, description: 'Timeline de actividades' })
  getActivitiesTimeline(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getActivitiesTimeline(campaignId, filters);
  }

  @Get('points/distribution')
  @ApiOperation({ summary: 'Distribución de puntos entre usuarios' })
  @ApiResponse({ status: 200, description: 'Distribución de puntos' })
  getPointsDistribution(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getPointsDistribution(campaignId, filters);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Tabla de clasificación de usuarios' })
  @ApiResponse({ status: 200, description: 'Leaderboard' })
  getLeaderboard(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getLeaderboard(campaignId, filters, filters.limit);
  }

  @Get('recent-activities')
  @ApiOperation({ summary: 'Actividades recientes' })
  @ApiResponse({ status: 200, description: 'Lista de actividades recientes' })
  getRecentActivities(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getRecentActivities(
      campaignId,
      filters,
      filters.limit,
    );
  }

  @Get('activities/by-category')
  @ApiOperation({ summary: 'Actividades agrupadas por categoría' })
  @ApiResponse({ status: 200, description: 'Actividades por categoría' })
  getActivitiesByCategory(
    @Param('campaignId') campaignId: string,
    @Query() filters: AnalyticsFiltersDto,
  ) {
    return this.analyticsService.getActivitiesByCategory(campaignId, filters);
  }
}
