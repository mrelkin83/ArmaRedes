import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RedemptionStatus } from '@prisma/client';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
import { ROLES } from '@/shared/constants/permissions';
import { IncentivesSettingsService } from './incentives-settings.service';
import { AgreementsService } from './agreements.service';
import { WorkPointsService } from './work-points.service';
import { CatalogService } from './catalog.service';
import { RedemptionsService } from './redemptions.service';
import { ExportService } from './export.service';
import {
  AcceptAgreementDto,
  AdjustLedgerDto,
  CreateItemDto,
  CreateTemplateDto,
  RequestRedemptionDto,
  ReviewNoteDto,
  RevokeAgreementDto,
  SetPaidWorkDto,
  UpdateItemDto,
  UpdateSettingsDto,
} from './dto/incentives.dto';

const ADMIN = [ROLES.CAMPAIGN_ADMIN];
const ADMIN_COMANDO = [ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL];
const READERS = [ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.AUDITOR];

const actorOf = (req: any) => ({
  userId: req.user.userId as string,
  role: req.user.role as string,
});

function parseStatus(status?: string): RedemptionStatus | undefined {
  if (!status) return undefined;
  if (!(status in RedemptionStatus)) throw new BadRequestException('Estado inválido');
  return status as RedemptionStatus;
}

@ApiTags('Incentives')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller('campaigns/:campaignId/incentives')
export class IncentivesController {
  constructor(
    private readonly settings: IncentivesSettingsService,
    private readonly agreements: AgreementsService,
    private readonly workPoints: WorkPointsService,
    private readonly catalog: CatalogService,
    private readonly redemptions: RedemptionsService,
    private readonly exporter: ExportService
  ) {}

  // ============ ACTIVISTA ============

  @Get('status')
  @ApiOperation({ summary: 'Estado del módulo de incentivos para el usuario actual' })
  async status(@Request() req: any, @Param('campaignId') campaignId: string) {
    const userId = req.user.userId as string;
    const settings = await this.settings.get(campaignId);
    const [template, acceptance, balance, monthUsedCOP, types] = await Promise.all([
      this.agreements.getActiveTemplate(campaignId),
      this.agreements.getValidAcceptance(userId, campaignId),
      this.workPoints.getBalance(userId),
      this.redemptions.monthUsedCOP(userId, campaignId),
      this.settings.listActivityTypes(),
    ]);
    return {
      enabled: settings.enabled,
      blackoutActive: this.settings.isBlackoutActive(settings),
      blackoutEnd: settings.blackoutEnd,
      agreement: {
        required: settings.enabled && !!template && !acceptance,
        activeTemplate: template
          ? {
              id: template.id,
              version: template.version,
              title: template.title,
              body: template.body,
            }
          : null,
        myAcceptance: acceptance
          ? {
              id: acceptance.id,
              version: acceptance.version,
              acceptedAt: acceptance.acceptedAt,
              fullName: acceptance.fullName,
            }
          : null,
      },
      balance,
      monthUsedCOP,
      monthlyCapCOP: settings.monthlyCapCOP,
      paidTaskTypes: types
        .filter((t) => t.isPaidWork && t.workPoints > 0)
        .map((t) => ({ id: t.id, code: t.code, name: t.name, workPoints: t.workPoints })),
    };
  }

  @Post('agreement/accept')
  @ApiOperation({ summary: 'Aceptar la versión vigente del acuerdo de prestación de servicios' })
  accept(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: AcceptAgreementDto
  ) {
    return this.agreements.accept(req.user.userId, campaignId, dto, {
      ip: req.ip,
      userAgent: req.headers?.['user-agent'],
    });
  }

  @Post('agreement/revoke')
  @ApiOperation({ summary: 'Revocar mi aceptación del acuerdo' })
  revoke(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: RevokeAgreementDto
  ) {
    return this.agreements.revoke(req.user.userId, campaignId, dto.reason);
  }

  @Get('ledger')
  @ApiOperation({ summary: 'Mi libro de puntos de trabajo' })
  ledger(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number
  ) {
    return this.workPoints.getLedger(req.user.userId, campaignId, limit ?? 50);
  }

  @Get('catalog')
  @ApiOperation({ summary: 'Catálogo de incentivos disponibles' })
  catalogActive(@Param('campaignId') campaignId: string) {
    return this.catalog.listActive(campaignId);
  }

  @Post('redemptions')
  @ApiOperation({ summary: 'Solicitar un canje' })
  requestRedemption(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: RequestRedemptionDto
  ) {
    return this.redemptions.request(req.user.userId, campaignId, dto.itemId);
  }

  @Get('redemptions/mine')
  @ApiOperation({ summary: 'Mis canjes' })
  mine(@Request() req: any, @Param('campaignId') campaignId: string) {
    return this.redemptions.listMine(req.user.userId, campaignId);
  }

  @Post('redemptions/:id/cancel')
  @ApiOperation({ summary: 'Cancelar un canje pendiente propio' })
  cancel(@Request() req: any, @Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.redemptions.cancel(req.user.userId, campaignId, id);
  }

  // ============ ADMIN ============

  @Get('settings')
  @Roles(...READERS)
  getSettings(@Param('campaignId') campaignId: string) {
    return this.settings.get(campaignId);
  }

  @Put('settings')
  @Roles(...ADMIN)
  @ApiOperation({ summary: 'Configurar el módulo (habilitar exige confirmación legal)' })
  updateSettings(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: UpdateSettingsDto
  ) {
    return this.settings.update(campaignId, req.user.userId, dto);
  }

  @Get('agreement/templates')
  @Roles(...READERS)
  listTemplates(@Param('campaignId') campaignId: string) {
    return this.agreements.listTemplates(campaignId);
  }

  @Post('agreement/templates')
  @Roles(...ADMIN)
  createTemplate(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: CreateTemplateDto
  ) {
    return this.agreements.createTemplate(campaignId, req.user.userId, dto);
  }

  @Get('activity-types')
  @Roles(...READERS)
  activityTypes() {
    return this.settings.listActivityTypes();
  }

  @Put('activity-types/:id/paid-work')
  @Roles(...ADMIN)
  @ApiOperation({ summary: 'Marcar un tipo de actividad como trabajo pagable' })
  setPaidWork(@Request() req: any, @Param('id') id: string, @Body() dto: SetPaidWorkDto) {
    return this.settings.setPaidWork(id, req.user.userId, dto);
  }

  @Get('catalog/all')
  @Roles(...READERS)
  catalogAll(@Param('campaignId') campaignId: string) {
    return this.catalog.listAll(campaignId);
  }

  @Post('catalog')
  @Roles(...ADMIN_COMANDO)
  createItem(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: CreateItemDto
  ) {
    return this.catalog.create(campaignId, req.user.userId, dto);
  }

  @Put('catalog/:id')
  @Roles(...ADMIN_COMANDO)
  updateItem(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() dto: UpdateItemDto
  ) {
    return this.catalog.update(campaignId, id, req.user.userId, dto);
  }

  @Delete('catalog/:id')
  @Roles(...ADMIN_COMANDO)
  removeItem(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string
  ) {
    return this.catalog.remove(campaignId, id, req.user.userId);
  }

  @Get('redemptions')
  @Roles(...READERS)
  listRedemptions(@Param('campaignId') campaignId: string, @Query('status') status?: string) {
    return this.redemptions.listAll(campaignId, parseStatus(status));
  }

  @Post('redemptions/:id/approve')
  @Roles(...ADMIN_COMANDO)
  approve(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() dto: ReviewNoteDto
  ) {
    return this.redemptions.approve(actorOf(req), campaignId, id, dto.note);
  }

  @Post('redemptions/:id/reject')
  @Roles(...ADMIN_COMANDO)
  reject(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() dto: ReviewNoteDto
  ) {
    return this.redemptions.reject(actorOf(req), campaignId, id, dto.note);
  }

  @Post('redemptions/:id/deliver')
  @Roles(...ADMIN_COMANDO)
  deliver(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() dto: ReviewNoteDto
  ) {
    return this.redemptions.deliver(actorOf(req), campaignId, id, dto.note);
  }

  @Post('ledger/adjust')
  @Roles(...ADMIN)
  @ApiOperation({ summary: 'Ajuste manual del libro de puntos de trabajo' })
  adjust(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: AdjustLedgerDto
  ) {
    return this.workPoints.adjust(campaignId, req.user.userId, dto);
  }

  @Get('export/redemptions.csv')
  @Roles(...READERS)
  async exportRedemptions(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Res({ passthrough: true }) res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: string
  ) {
    const csv = await this.exporter.redemptionsCsv(campaignId, req.user.userId, {
      from,
      to,
      status: parseStatus(status),
    });
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="canjes.csv"',
      'Cache-Control': 'no-store',
    });
    return csv;
  }

  @Get('export/agreements.csv')
  @Roles(...READERS)
  async exportAgreements(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Res({ passthrough: true }) res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const csv = await this.exporter.agreementsCsv(campaignId, req.user.userId, { from, to });
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="acuerdos.csv"',
      'Cache-Control': 'no-store',
    });
    return csv;
  }
}
