import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { ActivityEvidenceService, EVIDENCE_MAX_SIZE_BYTES } from './activity-evidence.service';
import { ActivitiesService } from './activities.service';
import {
  CreateActivityDto,
  UpdateActivityDto,
  ApproveActivityDto,
  ActivityFiltersDto,
  UploadEvidenceDto,
} from './dto';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
import { Roles } from '@/common/decorators/roles.decorator';
import { ROLES } from '@/shared/constants/permissions';

/** Roles que pueden aprobar/rechazar (el RolesGuard global aplica @Roles). */
const APPROVER_ROLES = [
  ROLES.CAMPAIGN_ADMIN,
  ROLES.COMANDO_CENTRAL,
  ROLES.LIDER_NODO,
  ROLES.COORDINADOR,
];

const actorOf = (req: any) => ({ userId: req.user.userId, role: req.user.role });

@ApiTags('Activities')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller('campaigns/:campaignId/activities')
export class ActivitiesController {
  constructor(
    private readonly activitiesService: ActivitiesService,
    private readonly evidenceService: ActivityEvidenceService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva actividad' })
  @ApiResponse({ status: 201, description: 'Actividad creada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Tipo de actividad no encontrado' })
  create(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() createActivityDto: CreateActivityDto
  ) {
    const userId = req.user.userId;
    return this.activitiesService.create(userId, createActivityDto, campaignId);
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
  findAll(@Request() req: any, @Query() filters: ActivityFiltersDto) {
    return this.activitiesService.findAll(actorOf(req), filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas de actividades' })
  @ApiResponse({ status: 200, description: 'Estadísticas de actividades' })
  getStats(
    @Request() req: any,
    @Query('userId') userId?: string,
    @Query('territoryId') territoryId?: string
  ) {
    return this.activitiesService.getStats(actorOf(req), userId, territoryId);
  }

  @Get('pending-approvals')
  @ApiOperation({ summary: 'Obtener actividades pendientes de aprobación' })
  @ApiResponse({ status: 200, description: 'Actividades pendientes' })
  @Roles(...APPROVER_ROLES)
  getPendingApprovals(
    @Request() req: any,
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number
  ) {
    return this.activitiesService.getPendingApprovals(actorOf(req), limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una actividad por ID' })
  @ApiResponse({ status: 200, description: 'Actividad encontrada' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  findOne(@Request() req: any, @Param('id') id: string) {
    return this.activitiesService.findOne(actorOf(req), id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad actualizada' })
  @ApiResponse({ status: 403, description: 'Sin permisos para editar' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateActivityDto: UpdateActivityDto
  ) {
    return this.activitiesService.update(id, actorOf(req), updateActivityDto);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Aprobar o rechazar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad procesada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  @Roles(...APPROVER_ROLES)
  approveOrReject(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() approveActivityDto: ApproveActivityDto
  ) {
    return this.activitiesService.approveOrReject(id, actorOf(req), campaignId, approveActivityDto);
  }

  // ============ EVIDENCIAS ============

  @Post(':id/evidence')
  @ApiOperation({ summary: 'Subir una evidencia (foto + geolocalización) a una actividad' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'Evidencia almacenada' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: EVIDENCE_MAX_SIZE_BYTES } }))
  uploadEvidence(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @UploadedFile() file: any,
    @Body() meta: UploadEvidenceDto
  ) {
    return this.evidenceService.upload(
      id,
      campaignId,
      { userId: req.user.userId, role: req.user.role },
      file,
      meta
    );
  }

  @Get(':id/evidence')
  @ApiOperation({ summary: 'Listar evidencias de una actividad (dueño o aprobadores)' })
  listEvidence(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string
  ) {
    return this.evidenceService.list(id, campaignId, {
      userId: req.user.userId,
      role: req.user.role,
    });
  }

  @Get(':id/evidence/:evidenceId/file')
  @ApiOperation({ summary: 'Descargar el archivo de una evidencia (autenticado)' })
  async downloadEvidence(
    @Request() req: any,
    @Param('id') id: string,
    @Param('evidenceId') evidenceId: string,
    @Res({ passthrough: true }) res: Response
  ) {
    const { stream, mimeType } = await this.evidenceService.getFile(id, evidenceId, {
      userId: req.user.userId,
      role: req.user.role,
    });
    res.set({
      'Content-Type': mimeType,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(stream);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una actividad' })
  @ApiResponse({ status: 200, description: 'Actividad eliminada' })
  @ApiResponse({ status: 403, description: 'Sin permisos para eliminar' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  remove(@Request() req: any, @Param('id') id: string) {
    return this.activitiesService.remove(id, actorOf(req));
  }
}
