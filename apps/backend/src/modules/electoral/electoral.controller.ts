import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ElectoralService } from './electoral.service';
import { ElectoralExtendedService } from './electoral-extended.service';
import { CreateElectoralPostDto, UpdateElectoralPostDto, CreateWitnessDto, CreateIncidentDto, UpdateIncidentDto } from './dto';
import { WitnessCheckInDto, WitnessCheckOutDto } from './dto/witness-checkin.dto';
import { ReportResultsDto } from './dto/report-results.dto';

@ApiTags('Electoral')
@ApiBearerAuth()
@Controller('electoral')
export class ElectoralController {
  constructor(
    private readonly electoralService: ElectoralService,
    private readonly extendedService: ElectoralExtendedService,
  ) {}

  @Post('posts')
  @ApiOperation({ summary: 'Crear casilla electoral' })
  createPost(@Body() createDto: CreateElectoralPostDto) {
    return this.electoralService.createPost(createDto);
  }

  @Get('posts')
  @ApiOperation({ summary: 'Listar casillas electorales' })
  findAllPosts(@Query('territoryId') territoryId?: string) {
    return this.electoralService.findAllPosts(territoryId);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'Obtener casilla electoral' })
  findOnePost(@Param('id') id: string) {
    return this.electoralService.findOnePost(id);
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Actualizar casilla electoral' })
  updatePost(@Param('id') id: string, @Body() updateDto: UpdateElectoralPostDto) {
    return this.electoralService.updatePost(id, updateDto);
  }

  @Delete('posts/:id')
  @ApiOperation({ summary: 'Eliminar casilla electoral' })
  removePost(@Param('id') id: string) {
    return this.electoralService.removePost(id);
  }

  @Post('witnesses')
  @ApiOperation({ summary: 'Asignar testigo electoral' })
  createWitness(@Body() createDto: CreateWitnessDto) {
    return this.electoralService.createWitness(createDto);
  }

  @Get('witnesses')
  @ApiOperation({ summary: 'Listar testigos electorales' })
  findAllWitnesses(@Query('postId') postId?: string) {
    return this.electoralService.findAllWitnesses(postId);
  }

  @Delete('witnesses/:id')
  @ApiOperation({ summary: 'Remover testigo electoral' })
  removeWitness(@Param('id') id: string) {
    return this.electoralService.removeWitness(id);
  }

  @Post('incidents')
  @ApiOperation({ summary: 'Reportar incidente electoral' })
  createIncident(@Request() req: any, @Body() createDto: CreateIncidentDto) {
    const userId = req.user?.userId || 'test-user-id';
    return this.electoralService.createIncident(userId, createDto);
  }

  @Get('incidents')
  @ApiOperation({ summary: 'Listar incidentes electorales' })
  findAllIncidents(@Query('postId') postId?: string, @Query('status') status?: string) {
    return this.electoralService.findAllIncidents(postId, status);
  }

  @Patch('incidents/:id')
  @ApiOperation({ summary: 'Actualizar incidente electoral' })
  updateIncident(@Param('id') id: string, @Body() updateDto: UpdateIncidentDto) {
    return this.electoralService.updateIncident(id, updateDto);
  }

  @Patch('incidents/:id/status')
  @ApiOperation({ summary: 'Actualizar estado de incidente' })
  updateIncidentStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.electoralService.updateIncidentStatus(id, status);
  }

  // ===== EXTENDED ENDPOINTS =====

  @Post('witnesses/check-in')
  @ApiOperation({ summary: 'Check-in de testigo electoral' })
  @ApiResponse({ status: 200, description: 'Check-in exitoso' })
  witnessCheckIn(@Request() req: any, @Body() checkInDto: WitnessCheckInDto) {
    const userId = req.user?.userId || 'test-user-id';
    return this.extendedService.witnessCheckIn(userId, checkInDto);
  }

  @Post('witnesses/check-out')
  @ApiOperation({ summary: 'Check-out de testigo electoral' })
  @ApiResponse({ status: 200, description: 'Check-out exitoso' })
  witnessCheckOut(@Request() req: any, @Body() checkOutDto: WitnessCheckOutDto) {
    const userId = req.user?.userId || 'test-user-id';
    return this.extendedService.witnessCheckOut(userId, checkOutDto);
  }

  @Get('witnesses/status')
  @ApiOperation({ summary: 'Obtener estado de check-in actual' })
  getWitnessStatus(@Request() req: any) {
    const userId = req.user?.userId || 'test-user-id';
    return this.extendedService.getWitnessCheckInStatus(userId);
  }

  @Post('results')
  @ApiOperation({ summary: 'Reportar resultados de votación' })
  @ApiResponse({ status: 201, description: 'Resultados reportados' })
  reportResults(@Request() req: any, @Body() resultsDto: ReportResultsDto) {
    const userId = req.user?.userId || 'test-user-id';
    return this.extendedService.reportResults(userId, resultsDto);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Dashboard en tiempo real' })
  @ApiResponse({ status: 200, description: 'Estadísticas del día electoral' })
  getDashboard(@Query('campaignId') campaignId?: string) {
    return this.extendedService.getDashboard(campaignId);
  }

  @Get('results/consolidated')
  @ApiOperation({ summary: 'Resultados consolidados' })
  getConsolidatedResults(@Query('territoryId') territoryId?: string) {
    return this.extendedService.getConsolidatedResults(territoryId);
  }

  @Get('export/official')
  @ApiOperation({ summary: 'Exportar datos oficiales' })
  exportOfficialData() {
    return this.extendedService.exportOfficialData();
  }

  @Get('incidents/critical')
  @ApiOperation({ summary: 'Incidentes críticos en tiempo real' })
  getCriticalIncidents() {
    return this.extendedService.getCriticalIncidents();
  }
}
