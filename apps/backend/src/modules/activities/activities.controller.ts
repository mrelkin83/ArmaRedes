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
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto, UpdateActivityDto, ApproveActivityDto, ActivityFiltersDto } from './dto';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';
// import { Role } from '@prisma/client';

@ApiTags('Activities')
@ApiBearerAuth()
// @UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campaigns/:campaignId/activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva actividad' })
  @ApiResponse({ status: 201, description: 'Actividad creada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Tipo de actividad no encontrado' })
  create(@Request() req: any, @Body() createActivityDto: CreateActivityDto) {
    const userId = req.user?.userId || 'test-user-id'; // TODO: Get from JWT
    return this.activitiesService.create(userId, createActivityDto);
  }

  @Get('types')
  @ApiOperation({ summary: 'Obtener tipos de actividades disponibles' })
  @ApiResponse({ status: 200, description: 'Lista de tipos de actividades' })
  getActivityTypes(@Param('campaignId') campaignId: string) {
    return this.activitiesService.getActivityTypes(campaignId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar actividades con filtros' })
  @ApiResponse({ status: 200, description: 'Lista de actividades' })
  findAll(@Query() filters: ActivityFiltersDto) {
    return this.activitiesService.findAll(filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas de actividades' })
  @ApiResponse({ status: 200, description: 'Estadísticas de actividades' })
  getStats(
    @Query('userId') userId?: string,
    @Query('territoryId') territoryId?: string,
  ) {
    return this.activitiesService.getStats(userId, territoryId);
  }

  @Get('pending-approvals')
  @ApiOperation({ summary: 'Obtener actividades pendientes de aprobación' })
  @ApiResponse({ status: 200, description: 'Actividades pendientes' })
  // @Roles(Role.COORDINADOR, Role.LIDER_NODO, Role.COMANDO_CENTRAL, Role.CAMPAIGN_ADMIN)
  getPendingApprovals(@Request() req: any, @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number) {
    const approverId = req.user?.userId || 'test-user-id';
    return this.activitiesService.getPendingApprovals(approverId, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una actividad por ID' })
  @ApiResponse({ status: 200, description: 'Actividad encontrada' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  findOne(@Param('id') id: string) {
    return this.activitiesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad actualizada' })
  @ApiResponse({ status: 403, description: 'Sin permisos para editar' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateActivityDto: UpdateActivityDto,
  ) {
    const userId = req.user?.userId || 'test-user-id';
    return this.activitiesService.update(id, userId, updateActivityDto);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Aprobar o rechazar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad procesada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  // @Roles(Role.COORDINADOR, Role.LIDER_NODO, Role.COMANDO_CENTRAL, Role.CAMPAIGN_ADMIN)
  approveOrReject(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() approveActivityDto: ApproveActivityDto,
  ) {
    const approverId = req.user?.userId || 'test-user-id';
    return this.activitiesService.approveOrReject(id, approverId, campaignId, approveActivityDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad eliminada' })
  @ApiResponse({ status: 403, description: 'Sin permisos para eliminar' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  remove(@Request() req: any, @Param('id') id: string) {
    const userId = req.user?.userId || 'test-user-id';
    return this.activitiesService.remove(id, userId);
  }
}
