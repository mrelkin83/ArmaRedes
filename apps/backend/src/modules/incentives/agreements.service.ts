import { createHash } from 'crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AcceptAgreementDto, CreateTemplateDto } from './dto/incentives.dto';
import { IncentivesSettingsService } from './incentives-settings.service';

@Injectable()
export class AgreementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: IncentivesSettingsService
  ) {}

  getActiveTemplate(campaignId: string) {
    return this.prisma.serviceAgreementTemplate.findFirst({
      where: { campaignId, active: true },
      orderBy: { version: 'desc' },
    });
  }

  listTemplates(campaignId: string) {
    return this.prisma.serviceAgreementTemplate.findMany({
      where: { campaignId },
      orderBy: { version: 'desc' },
    });
  }

  /** Crea una nueva versión y desactiva las anteriores (obliga a re-aceptar). */
  async createTemplate(campaignId: string, actorId: string, dto: CreateTemplateDto) {
    const created = await this.prisma.$transaction(async (tx) => {
      const last = await tx.serviceAgreementTemplate.findFirst({
        where: { campaignId },
        orderBy: { version: 'desc' },
      });
      await tx.serviceAgreementTemplate.updateMany({
        where: { campaignId, active: true },
        data: { active: false },
      });
      return tx.serviceAgreementTemplate.create({
        data: {
          campaignId,
          version: (last?.version ?? 0) + 1,
          title: dto.title.trim(),
          body: dto.body,
          active: true,
          createdById: actorId,
        },
      });
    });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_AGREEMENT_TEMPLATE_CREATED',
      resource: 'ServiceAgreementTemplate',
      resourceId: created.id,
      changes: { campaignId, version: created.version, title: created.title },
    });
    return created;
  }

  /**
   * Aceptación vigente: de la versión activa, no revocada y firmada a más
   * tardar en `at` (por defecto, ahora).
   */
  async getValidAcceptance(userId: string, campaignId: string, at: Date = new Date()) {
    const template = await this.getActiveTemplate(campaignId);
    if (!template) return null;
    return this.prisma.serviceAgreementAcceptance.findFirst({
      where: {
        userId,
        campaignId,
        templateId: template.id,
        revokedAt: null,
        acceptedAt: { lte: at },
      },
      orderBy: { acceptedAt: 'desc' },
    });
  }

  async accept(
    userId: string,
    campaignId: string,
    dto: AcceptAgreementDto,
    meta: { ip?: string; userAgent?: string }
  ) {
    if (dto.confirm !== true) {
      throw new BadRequestException('Debes confirmar que leíste y aceptas el acuerdo.');
    }
    const settings = await this.settings.get(campaignId);
    if (!settings.enabled) {
      throw new BadRequestException('Esta campaña aún no tiene incentivos habilitados.');
    }
    const template = await this.prisma.serviceAgreementTemplate.findUnique({
      where: { id: dto.templateId },
    });
    if (!template || template.campaignId !== campaignId || !template.active) {
      throw new BadRequestException(
        'La versión del acuerdo ya no está vigente. Recarga la página para ver la versión actual.'
      );
    }
    const existing = await this.getValidAcceptance(userId, campaignId);
    if (existing) return existing;

    const accepted = await this.prisma.serviceAgreementAcceptance.create({
      data: {
        campaignId,
        userId,
        templateId: template.id,
        version: template.version,
        fullName: dto.fullName.trim(),
        documentType: dto.documentType.trim().toUpperCase(),
        documentNumber: dto.documentNumber.trim(),
        bodySha256: createHash('sha256').update(template.body, 'utf8').digest('hex'),
        ip: meta.ip?.slice(0, 64),
        userAgent: meta.userAgent?.slice(0, 500),
      },
    });
    await this.audit.createLog({
      userId,
      action: 'INCENTIVES_AGREEMENT_ACCEPTED',
      resource: 'ServiceAgreementAcceptance',
      resourceId: accepted.id,
      changes: { campaignId, version: accepted.version, bodySha256: accepted.bodySha256 },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return accepted;
  }

  async revoke(userId: string, campaignId: string, reason?: string) {
    const result = await this.prisma.serviceAgreementAcceptance.updateMany({
      where: { userId, campaignId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason?.trim() || null },
    });
    await this.audit.createLog({
      userId,
      action: 'INCENTIVES_AGREEMENT_REVOKED',
      resource: 'ServiceAgreementAcceptance',
      changes: { campaignId, revoked: result.count, reason: reason ?? null },
    });
    return { revoked: result.count };
  }
}
