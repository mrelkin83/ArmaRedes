import { Controller, Get, Query, Param, UseGuards, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ReportsService } from './reports.service';
import { ExportService } from './export.service';
import { ReportFiltersDto, ReportFormat } from './dto';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('campaigns/:campaignId/reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly exportService: ExportService
  ) {}

  @Get()
  @ApiOperation({ summary: 'Obtener lista de reportes disponibles' })
  @ApiResponse({ status: 200, description: 'Lista de reportes disponibles' })
  getAvailableReports() {
    return this.reportsService.getAvailableReports();
  }

  @Get('activities')
  @ApiOperation({ summary: 'Generar reporte de actividades' })
  @ApiResponse({ status: 200, description: 'Reporte de actividades generado' })
  async getActivitiesReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto
  ) {
    return this.reportsService.generateActivitiesReport(campaignId, filters);
  }

  @Get('users')
  @ApiOperation({ summary: 'Generar reporte de usuarios' })
  @ApiResponse({ status: 200, description: 'Reporte de usuarios generado' })
  async getUsersReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto
  ) {
    return this.reportsService.generateUsersReport(campaignId, filters);
  }

  @Get('territories')
  @ApiOperation({ summary: 'Generar reporte de territorios' })
  @ApiResponse({ status: 200, description: 'Reporte de territorios generado' })
  async getTerritoriesReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto
  ) {
    return this.reportsService.generateTerritoriesReport(campaignId, filters);
  }

  @Get('gamification')
  @ApiOperation({ summary: 'Generar reporte de gamificación' })
  @ApiResponse({ status: 200, description: 'Reporte de gamificación generado' })
  async getGamificationReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto
  ) {
    return this.reportsService.generateGamificationReport(campaignId, filters);
  }

  @Get('export/activities')
  @ApiOperation({ summary: 'Exportar reporte de actividades' })
  @ApiQuery({ name: 'format', enum: ReportFormat, required: false })
  @ApiResponse({ status: 200, description: 'Archivo de reporte generado' })
  async exportActivitiesReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto,
    @Res() res: Response
  ) {
    const reportData = await this.reportsService.generateActivitiesReport(campaignId, filters);
    const format = filters.format || ReportFormat.PDF;

    if (format === ReportFormat.PDF) {
      const buffer = await this.exportService.generatePDF(reportData, 'activities');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="reporte-actividades.pdf"`);
      res.send(buffer);
    } else if (format === ReportFormat.EXCEL) {
      const buffer = await this.exportService.generateExcel(reportData, 'activities');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="reporte-actividades.xlsx"`);
      res.send(buffer);
    } else {
      res.json(reportData);
    }
  }

  @Get('export/users')
  @ApiOperation({ summary: 'Exportar reporte de usuarios' })
  @ApiQuery({ name: 'format', enum: ReportFormat, required: false })
  @ApiResponse({ status: 200, description: 'Archivo de reporte generado' })
  async exportUsersReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto,
    @Res() res: Response
  ) {
    const reportData = await this.reportsService.generateUsersReport(campaignId, filters);
    const format = filters.format || ReportFormat.PDF;

    if (format === ReportFormat.PDF) {
      const buffer = await this.exportService.generatePDF(reportData, 'users');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="reporte-usuarios.pdf"`);
      res.send(buffer);
    } else if (format === ReportFormat.EXCEL) {
      const buffer = await this.exportService.generateExcel(reportData, 'users');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="reporte-usuarios.xlsx"`);
      res.send(buffer);
    } else {
      res.json(reportData);
    }
  }

  @Get('export/territories')
  @ApiOperation({ summary: 'Exportar reporte de territorios' })
  @ApiQuery({ name: 'format', enum: ReportFormat, required: false })
  @ApiResponse({ status: 200, description: 'Archivo de reporte generado' })
  async exportTerritoriesReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto,
    @Res() res: Response
  ) {
    const reportData = await this.reportsService.generateTerritoriesReport(campaignId, filters);
    const format = filters.format || ReportFormat.PDF;

    if (format === ReportFormat.PDF) {
      const buffer = await this.exportService.generatePDF(reportData, 'territories');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="reporte-territorios.pdf"`);
      res.send(buffer);
    } else if (format === ReportFormat.EXCEL) {
      const buffer = await this.exportService.generateExcel(reportData, 'territories');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="reporte-territorios.xlsx"`);
      res.send(buffer);
    } else {
      res.json(reportData);
    }
  }

  @Get('export/gamification')
  @ApiOperation({ summary: 'Exportar reporte de gamificación' })
  @ApiQuery({ name: 'format', enum: ReportFormat, required: false })
  @ApiResponse({ status: 200, description: 'Archivo de reporte generado' })
  async exportGamificationReport(
    @Param('campaignId') campaignId: string,
    @Query() filters: ReportFiltersDto,
    @Res() res: Response
  ) {
    const reportData = await this.reportsService.generateGamificationReport(campaignId, filters);
    const format = filters.format || ReportFormat.PDF;

    if (format === ReportFormat.PDF) {
      const buffer = await this.exportService.generatePDF(reportData, 'gamification');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="reporte-gamificacion.pdf"`);
      res.send(buffer);
    } else if (format === ReportFormat.EXCEL) {
      const buffer = await this.exportService.generateExcel(reportData, 'gamification');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="reporte-gamificacion.xlsx"`);
      res.send(buffer);
    } else {
      res.json(reportData);
    }
  }
}
