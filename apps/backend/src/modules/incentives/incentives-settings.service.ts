import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UpdateSettingsDto, SetPaidWorkDto } from './dto/incentives.dto';
import { FORBIDDEN_PAID_MESSAGE, isForbiddenPaidCode } from './incentives.constants';

@Injectable()
export class IncentivesSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  /** Configuración de la campaña; se crea deshabilitada si no existe. */
  async get(campaignId: string) {
    const existing = await this.prisma.incentiveSettings.findUnique({ where: { campaignId } });
    if (existing) return existing;
    return this.prisma.incentiveSettings.upsert({
      where: { campaignId },
      update: {},
      create: { campaignId, enabled: false },
    });
  }

  isBlackoutActive(
    settings: { blackoutStart?: Date | null; blackoutEnd?: Date | null },
    now: Date = new Date()
  ): boolean {
    if (!settings.blackoutStart || !settings.blackoutEnd) return false;
    return now >= settings.blackoutStart && now <= settings.blackoutEnd;
  }

  async update(campaignId: string, actorId: string, dto: UpdateSettingsDto) {
    const current = await this.get(campaignId);
    const data: Record<string, unknown> = {};

    if (dto.monthlyCapCOP !== undefined) data.monthlyCapCOP = dto.monthlyCapCOP;

    const start =
      dto.blackoutStart !== undefined
        ? dto.blackoutStart
          ? new Date(dto.blackoutStart)
          : null
        : current.blackoutStart;
    const end =
      dto.blackoutEnd !== undefined
        ? dto.blackoutEnd
          ? new Date(dto.blackoutEnd)
          : null
        : current.blackoutEnd;
    if ((start && !end) || (!start && end)) {
      throw new BadRequestException(
        'El periodo de bloqueo requiere fecha de inicio y de fin (o ninguna de las dos).'
      );
    }
    if (start && end && end <= start) {
      throw new BadRequestException('El fin del periodo de bloqueo debe ser posterior al inicio.');
    }
    data.blackoutStart = start;
    data.blackoutEnd = end;

    if (dto.enabled === true) {
      if (dto.legalReviewConfirmed !== true) {
        throw new BadRequestException(
          'Para habilitar los incentivos debes confirmar que el abogado de la campaña revisó y aprobó el esquema (legalReviewConfirmed: true).'
        );
      }
      const template = await this.prisma.serviceAgreementTemplate.findFirst({
        where: { campaignId, active: true },
      });
      if (!template) {
        throw new BadRequestException(
          'Debe existir una plantilla de acuerdo activa antes de habilitar los incentivos.'
        );
      }
      data.enabled = true;
      data.legalReviewConfirmedAt = new Date();
      data.legalReviewConfirmedBy = actorId;
    } else if (dto.enabled === false) {
      data.enabled = false;
    }

    const updated = await this.prisma.incentiveSettings.update({ where: { campaignId }, data });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_SETTINGS_UPDATED',
      resource: 'IncentiveSettings',
      resourceId: updated.id,
      changes: {
        campaignId,
        enabled: updated.enabled,
        monthlyCapCOP: updated.monthlyCapCOP,
        blackoutStart: updated.blackoutStart,
        blackoutEnd: updated.blackoutEnd,
        legalReviewConfirmed: dto.enabled === true,
      },
    });
    return updated;
  }

  /** Tipos de actividad con su estado de pago; los prohibidos se marcan. */
  async listActivityTypes() {
    const types = await this.prisma.activityType.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    return types.map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      category: t.category,
      requiresEvidence: t.requiresEvidence,
      isPaidWork: t.isPaidWork,
      workPoints: t.workPoints,
      paidWorkForbidden: isForbiddenPaidCode(t.code),
    }));
  }

  async setPaidWork(activityTypeId: string, actorId: string, dto: SetPaidWorkDto) {
    const type = await this.prisma.activityType.findUnique({ where: { id: activityTypeId } });
    if (!type) throw new NotFoundException('Tipo de actividad no encontrado');

    if (dto.isPaidWork && isForbiddenPaidCode(type.code)) {
      throw new BadRequestException(FORBIDDEN_PAID_MESSAGE);
    }
    if (dto.isPaidWork && dto.workPoints < 1) {
      throw new BadRequestException('Un tipo pagable debe otorgar al menos 1 punto de trabajo.');
    }

    const updated = await this.prisma.activityType.update({
      where: { id: activityTypeId },
      data: { isPaidWork: dto.isPaidWork, workPoints: dto.isPaidWork ? dto.workPoints : 0 },
    });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_PAID_WORK_SET',
      resource: 'ActivityType',
      resourceId: updated.id,
      changes: {
        code: updated.code,
        isPaidWork: updated.isPaidWork,
        workPoints: updated.workPoints,
      },
    });
    return updated;
  }
}
