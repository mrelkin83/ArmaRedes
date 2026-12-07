import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RedemptionStatus, WorkLedgerReason } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AgreementsService } from './agreements.service';
import { IncentivesSettingsService } from './incentives-settings.service';
import { WorkPointsService } from './work-points.service';
import { REVIEWER_ROLES, bogotaMonthRange } from './incentives.constants';

export interface RedemptionActor {
  userId: string;
  role: string;
}

const COUNTED_STATUSES: RedemptionStatus[] = [
  RedemptionStatus.PENDING,
  RedemptionStatus.APPROVED,
  RedemptionStatus.DELIVERED,
];

@Injectable()
export class RedemptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: IncentivesSettingsService,
    private readonly agreements: AgreementsService,
    private readonly workPoints: WorkPointsService
  ) {}

  /** Valor (COP) ya comprometido por la persona en el mes calendario de Bogotá. */
  async monthUsedCOP(
    userId: string,
    campaignId: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
    now: Date = new Date()
  ): Promise<number> {
    const { start, end } = bogotaMonthRange(now);
    const agg = await client.incentiveRedemption.aggregate({
      where: {
        userId,
        campaignId,
        status: { in: COUNTED_STATUSES },
        requestedAt: { gte: start, lt: end },
      },
      _sum: { unitValueCOP: true },
    });
    return agg._sum.unitValueCOP ?? 0;
  }

  async request(userId: string, campaignId: string, itemId: string) {
    const settings = await this.settings.get(campaignId);
    if (!settings.enabled) {
      throw new BadRequestException('Esta campaña aún no tiene incentivos habilitados.');
    }
    if (this.settings.isBlackoutActive(settings)) {
      throw new BadRequestException(
        'Los canjes están bloqueados temporalmente (periodo de bloqueo de la campaña).'
      );
    }
    const agreement = await this.agreements.getValidAcceptance(userId, campaignId);
    if (!agreement) {
      throw new BadRequestException(
        'Debes aceptar la versión vigente del acuerdo de prestación de servicios para canjear.'
      );
    }

    const redemption = await this.prisma.$transaction(async (tx) => {
      await this.workPoints.lockUser(tx, userId);

      const item = await tx.incentiveItem.findUnique({ where: { id: itemId } });
      if (!item || item.campaignId !== campaignId || !item.active) {
        throw new NotFoundException('Ítem no disponible');
      }

      const used = await this.monthUsedCOP(userId, campaignId, tx);
      if (used + item.unitValueCOP > settings.monthlyCapCOP) {
        throw new BadRequestException(
          'Este canje supera tu tope mensual de incentivos. Podrás canjear de nuevo el próximo mes.'
        );
      }

      const balance = await this.workPoints.getBalance(userId, tx);
      if (balance < item.workPointsCost) {
        throw new BadRequestException('No tienes puntos de trabajo suficientes para este ítem.');
      }

      if (item.stock !== null) {
        const dec = await tx.incentiveItem.updateMany({
          where: { id: item.id, stock: { gte: 1 } },
          data: { stock: { decrement: 1 } },
        });
        if (dec.count === 0) {
          throw new BadRequestException('Este ítem está agotado.');
        }
      }

      const created = await tx.incentiveRedemption.create({
        data: {
          campaignId,
          userId,
          itemId: item.id,
          itemName: item.name,
          category: item.category,
          unitValueCOP: item.unitValueCOP,
          workPointsSpent: item.workPointsCost,
          status: RedemptionStatus.PENDING,
          agreementAcceptanceId: agreement.id,
        },
      });
      await this.workPoints.appendEntry(tx, {
        campaignId,
        userId,
        amount: -item.workPointsCost,
        reason: WorkLedgerReason.REDEMPTION_HOLD,
        redemptionId: created.id,
        note: `Canje: ${item.name}`,
      });
      return created;
    });

    await this.audit.createLog({
      userId,
      action: 'INCENTIVES_REDEMPTION_REQUESTED',
      resource: 'IncentiveRedemption',
      resourceId: redemption.id,
      changes: {
        campaignId,
        itemName: redemption.itemName,
        unitValueCOP: redemption.unitValueCOP,
        workPointsSpent: redemption.workPointsSpent,
      },
    });
    return redemption;
  }

  listMine(userId: string, campaignId: string) {
    return this.prisma.incentiveRedemption.findMany({
      where: { userId, campaignId },
      orderBy: { requestedAt: 'desc' },
    });
  }

  listAll(campaignId: string, status?: RedemptionStatus) {
    return this.prisma.incentiveRedemption.findMany({
      where: { campaignId, ...(status ? { status } : {}) },
      orderBy: { requestedAt: 'desc' },
      take: 500,
      include: { user: { select: { id: true, fullName: true } } },
    });
  }

  /** Devuelve puntos y existencias de un canje que no se concreta. */
  private async refund(
    tx: Prisma.TransactionClient,
    r: { id: string; userId: string; campaignId: string; itemId: string; workPointsSpent: number },
    actorId: string,
    note: string
  ) {
    await this.workPoints.lockUser(tx, r.userId);
    await this.workPoints.appendEntry(tx, {
      campaignId: r.campaignId,
      userId: r.userId,
      amount: r.workPointsSpent,
      reason: WorkLedgerReason.REDEMPTION_REFUND,
      redemptionId: r.id,
      createdById: actorId,
      note,
    });
    const item = await tx.incentiveItem.findUnique({ where: { id: r.itemId } });
    if (item && item.stock !== null) {
      await tx.incentiveItem.update({ where: { id: item.id }, data: { stock: { increment: 1 } } });
    }
  }

  async cancel(userId: string, campaignId: string, id: string) {
    const r = await this.prisma.incentiveRedemption.findUnique({ where: { id } });
    if (!r || r.campaignId !== campaignId || r.userId !== userId) {
      throw new NotFoundException('Canje no encontrado');
    }
    await this.prisma.$transaction(async (tx) => {
      const res = await tx.incentiveRedemption.updateMany({
        where: { id, status: RedemptionStatus.PENDING },
        data: { status: RedemptionStatus.CANCELLED, reviewedAt: new Date() },
      });
      if (res.count === 0) {
        throw new BadRequestException('Solo puedes cancelar canjes pendientes.');
      }
      await this.refund(tx, r, userId, 'Canje cancelado por el beneficiario');
    });
    await this.audit.createLog({
      userId,
      action: 'INCENTIVES_REDEMPTION_CANCELLED',
      resource: 'IncentiveRedemption',
      resourceId: id,
      changes: { campaignId },
    });
    return { id, status: RedemptionStatus.CANCELLED };
  }

  private async loadForReview(actor: RedemptionActor, campaignId: string, id: string) {
    if (!REVIEWER_ROLES.includes(actor.role)) {
      throw new ForbiddenException('No tienes permiso para gestionar canjes.');
    }
    const r = await this.prisma.incentiveRedemption.findUnique({ where: { id } });
    if (!r || r.campaignId !== campaignId) throw new NotFoundException('Canje no encontrado');
    if (r.userId === actor.userId) {
      throw new ForbiddenException('No puedes gestionar tu propio canje.');
    }
    return r;
  }

  async approve(actor: RedemptionActor, campaignId: string, id: string, note?: string) {
    const r = await this.loadForReview(actor, campaignId, id);
    const settings = await this.settings.get(campaignId);
    if (!settings.enabled) {
      throw new BadRequestException('Esta campaña aún no tiene incentivos habilitados.');
    }
    if (this.settings.isBlackoutActive(settings)) {
      throw new BadRequestException(
        'No se pueden aprobar canjes durante el periodo de bloqueo de la campaña.'
      );
    }
    const res = await this.prisma.incentiveRedemption.updateMany({
      where: { id, status: RedemptionStatus.PENDING },
      data: {
        status: RedemptionStatus.APPROVED,
        reviewedById: actor.userId,
        reviewedAt: new Date(),
        reviewNote: note?.trim() || null,
      },
    });
    if (res.count === 0) throw new BadRequestException('El canje ya no está pendiente.');
    await this.auditReview('APPROVED', actor, r.id, campaignId, note);
    return { id, status: RedemptionStatus.APPROVED };
  }

  async reject(actor: RedemptionActor, campaignId: string, id: string, note?: string) {
    const r = await this.loadForReview(actor, campaignId, id);
    if (!note?.trim()) {
      throw new BadRequestException('Debes indicar el motivo del rechazo.');
    }
    await this.prisma.$transaction(async (tx) => {
      const res = await tx.incentiveRedemption.updateMany({
        where: { id, status: RedemptionStatus.PENDING },
        data: {
          status: RedemptionStatus.REJECTED,
          reviewedById: actor.userId,
          reviewedAt: new Date(),
          reviewNote: note.trim(),
        },
      });
      if (res.count === 0) throw new BadRequestException('El canje ya no está pendiente.');
      await this.refund(tx, r, actor.userId, 'Canje rechazado: se devuelven los puntos');
    });
    await this.auditReview('REJECTED', actor, r.id, campaignId, note);
    return { id, status: RedemptionStatus.REJECTED };
  }

  async deliver(actor: RedemptionActor, campaignId: string, id: string, note?: string) {
    const r = await this.loadForReview(actor, campaignId, id);
    const res = await this.prisma.incentiveRedemption.updateMany({
      where: { id, status: RedemptionStatus.APPROVED },
      data: {
        status: RedemptionStatus.DELIVERED,
        deliveredById: actor.userId,
        deliveredAt: new Date(),
        deliveryNote: note?.trim() || null,
      },
    });
    if (res.count === 0) {
      throw new BadRequestException('Solo se pueden entregar canjes aprobados.');
    }
    await this.auditReview('DELIVERED', actor, r.id, campaignId, note);
    return { id, status: RedemptionStatus.DELIVERED };
  }

  private auditReview(
    outcome: string,
    actor: RedemptionActor,
    id: string,
    campaignId: string,
    note?: string
  ) {
    return this.audit.createLog({
      userId: actor.userId,
      action: `INCENTIVES_REDEMPTION_${outcome}`,
      resource: 'IncentiveRedemption',
      resourceId: id,
      changes: { campaignId, note: note ?? null },
    });
  }
}
