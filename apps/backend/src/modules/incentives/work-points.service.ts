import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, WorkLedgerReason } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AgreementsService } from './agreements.service';
import { IncentivesSettingsService } from './incentives-settings.service';
import { isForbiddenPaidCode } from './incentives.constants';

export interface AppendLedgerParams {
  campaignId: string;
  userId: string;
  amount: number;
  reason: WorkLedgerReason;
  activityId?: string;
  redemptionId?: string;
  createdById?: string;
  note?: string;
}

export interface WorkPointsResult {
  awarded: number;
  reason?: string;
}

/**
 * Libro contable de puntos de trabajo. Está SEPARADO de los puntos de juego
 * (User.points): estos puntos solo provienen de actividades pagables verificadas
 * y jamás se mezclan con los del juego.
 */
@Injectable()
export class WorkPointsService {
  private readonly logger = new Logger(WorkPointsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: IncentivesSettingsService,
    private readonly agreements: AgreementsService
  ) {}

  /** Bloquea (hasta fin de la transacción) las escrituras de saldo de un usuario. */
  async lockUser(tx: Prisma.TransactionClient, userId: string): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'work-points:' + userId}))`;
  }

  async getBalance(userId: string, client: Prisma.TransactionClient | PrismaService = this.prisma) {
    const agg = await client.workPointsLedger.aggregate({
      where: { userId },
      _sum: { amount: true },
    });
    return agg._sum.amount ?? 0;
  }

  /**
   * Agrega un asiento al libro. DEBE llamarse dentro de una transacción donde
   * ya se hizo `lockUser`, para que el saldo no tenga condiciones de carrera.
   */
  async appendEntry(tx: Prisma.TransactionClient, p: AppendLedgerParams) {
    const balance = await this.getBalance(p.userId, tx);
    const balanceAfter = balance + p.amount;
    if (balanceAfter < 0) {
      throw new BadRequestException('Saldo de puntos de trabajo insuficiente.');
    }
    return tx.workPointsLedger.create({
      data: {
        campaignId: p.campaignId,
        userId: p.userId,
        amount: p.amount,
        balanceAfter,
        reason: p.reason,
        activityId: p.activityId,
        redemptionId: p.redemptionId,
        createdById: p.createdById,
        note: p.note,
      },
    });
  }

  getLedger(userId: string, campaignId: string, limit = 50) {
    return this.prisma.workPointsLedger.findMany({
      where: { userId, campaignId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Otorga puntos de trabajo por una actividad aprobada si cumple TODAS las
   * reglas. Idempotente por actividad. Nunca lanza por incumplimiento de
   * reglas: devuelve `{ awarded: 0, reason }`.
   */
  async onActivityApproved(activityId: string, campaignId: string): Promise<WorkPointsResult> {
    const skip = (reason: string): WorkPointsResult => ({ awarded: 0, reason });

    const settings = await this.settings.get(campaignId);
    if (!settings.enabled) return skip('MODULE_DISABLED');

    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      include: { activityType: true, evidences: true },
    });
    if (!activity) return skip('ACTIVITY_NOT_FOUND');
    if (activity.status !== 'APPROVED') return skip('NOT_APPROVED');
    if (!activity.approvedBy || activity.approvedBy === activity.userId) {
      return skip('NOT_APPROVED_BY_ANOTHER_PERSON');
    }

    const type = activity.activityType;
    if (!type.isPaidWork || type.workPoints < 1) return skip('NOT_PAID_WORK');
    if (isForbiddenPaidCode(type.code)) return skip('FORBIDDEN_TYPE');

    const validEvidences = (activity.evidences ?? []).filter((e) => !e.duplicateOfId);
    if (validEvidences.length < 1) return skip('NO_VALID_EVIDENCE');

    const hasLocation =
      (activity.latitude != null && activity.longitude != null) ||
      validEvidences.some((e) => e.latitude != null && e.longitude != null);
    if (!hasLocation) return skip('NO_LOCATION');

    const doneAt = activity.completedAt ?? activity.createdAt;
    const agreement = await this.agreements.getValidAcceptance(activity.userId, campaignId, doneAt);
    if (!agreement) return skip('NO_AGREEMENT_BEFORE_ACTIVITY');

    const already = await this.prisma.workPointsLedger.findUnique({ where: { activityId } });
    if (already) return skip('ALREADY_AWARDED');

    try {
      await this.prisma.$transaction(async (tx) => {
        await this.lockUser(tx, activity.userId);
        await this.appendEntry(tx, {
          campaignId,
          userId: activity.userId,
          amount: type.workPoints,
          reason: WorkLedgerReason.VERIFIED_ACTIVITY,
          activityId,
          createdById: activity.approvedBy,
          note: `Actividad verificada: ${type.name}`,
        });
      });
    } catch (error: any) {
      if (error?.code === 'P2002') return skip('ALREADY_AWARDED');
      throw error;
    }

    await this.audit.createLog({
      userId: activity.approvedBy,
      action: 'INCENTIVES_WORK_POINTS_AWARDED',
      resource: 'Activity',
      resourceId: activityId,
      changes: { campaignId, beneficiaryId: activity.userId, workPoints: type.workPoints },
    });
    return { awarded: type.workPoints };
  }

  /** Ajuste manual del libro por un administrador (nota obligatoria). */
  async adjust(
    campaignId: string,
    actorId: string,
    dto: { userId: string; amount: number; note: string }
  ) {
    if (!dto.amount) throw new BadRequestException('El monto del ajuste no puede ser cero.');
    if (!dto.note?.trim()) throw new BadRequestException('La nota del ajuste es obligatoria.');
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const entry = await this.prisma.$transaction(async (tx) => {
      await this.lockUser(tx, dto.userId);
      return this.appendEntry(tx, {
        campaignId,
        userId: dto.userId,
        amount: dto.amount,
        reason: WorkLedgerReason.ADJUSTMENT,
        createdById: actorId,
        note: dto.note.trim(),
      });
    });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_LEDGER_ADJUSTED',
      resource: 'WorkPointsLedger',
      resourceId: entry.id,
      changes: { campaignId, beneficiaryId: dto.userId, amount: dto.amount, note: dto.note },
    });
    return entry;
  }
}
