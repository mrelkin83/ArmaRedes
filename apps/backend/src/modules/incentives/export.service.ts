import { Injectable } from '@nestjs/common';
import { RedemptionStatus } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { parseDateRange } from './incentives.constants';

const BOM = '﻿';
const SEP = ';';

export const REDEMPTIONS_CSV_COLUMNS = [
  'fecha_entrega',
  'fecha_solicitud',
  'beneficiario',
  'tipo_documento',
  'documento',
  'item',
  'categoria',
  'valor_cop',
  'estado',
  'acuerdo_version',
  'acuerdo_aceptado_en',
  'aprobado_por',
  'entregado_por',
  'id_canje',
];

export const AGREEMENTS_CSV_COLUMNS = [
  'fecha_aceptacion',
  'beneficiario',
  'tipo_documento',
  'documento',
  'version',
  'hash_sha256',
  'ip',
  'estado',
  'revocado_en',
  'id_aceptacion',
];

function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = value instanceof Date ? value.toISOString() : String(value);
  // Evita inyección de fórmulas al abrir en Excel
  if (/^[=+\-@\t\r]/.test(s) && typeof value === 'string') s = `'${s}`;
  if (/[;"\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(columns: string[], rows: unknown[][]): string {
  const lines = [columns.join(SEP), ...rows.map((r) => r.map(cell).join(SEP))];
  return BOM + lines.join('\r\n') + '\r\n';
}

@Injectable()
export class ExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async redemptionsCsv(
    campaignId: string,
    actorId: string,
    filters: { from?: string; to?: string; status?: RedemptionStatus }
  ): Promise<string> {
    const range = parseDateRange(filters.from, filters.to);
    const items = await this.prisma.incentiveRedemption.findMany({
      where: {
        campaignId,
        ...(filters.status ? { status: filters.status } : {}),
        ...(range ? { requestedAt: range } : {}),
      },
      orderBy: { requestedAt: 'asc' },
      include: { agreementAcceptance: true },
    });
    const ids = Array.from(
      new Set(
        items.flatMap((r) => [r.reviewedById, r.deliveredById]).filter((v): v is string => !!v)
      )
    );
    const users = ids.length
      ? await this.prisma.user.findMany({
          where: { id: { in: ids } },
          select: { id: true, fullName: true },
        })
      : [];
    const names = new Map(users.map((u) => [u.id, u.fullName]));

    const rows = items.map((r) => [
      r.deliveredAt,
      r.requestedAt,
      r.agreementAcceptance?.fullName,
      r.agreementAcceptance?.documentType,
      r.agreementAcceptance?.documentNumber,
      r.itemName,
      r.category,
      r.unitValueCOP,
      r.status,
      r.agreementAcceptance?.version,
      r.agreementAcceptance?.acceptedAt,
      r.reviewedById ? (names.get(r.reviewedById) ?? r.reviewedById) : '',
      r.deliveredById ? (names.get(r.deliveredById) ?? r.deliveredById) : '',
      r.id,
    ]);
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_EXPORT_REDEMPTIONS',
      resource: 'IncentiveRedemption',
      changes: { campaignId, ...filters, rows: rows.length },
    });
    return toCsv(REDEMPTIONS_CSV_COLUMNS, rows);
  }

  async agreementsCsv(
    campaignId: string,
    actorId: string,
    filters: { from?: string; to?: string }
  ): Promise<string> {
    const range = parseDateRange(filters.from, filters.to);
    const [active, items] = await Promise.all([
      this.prisma.serviceAgreementTemplate.findFirst({
        where: { campaignId, active: true },
        select: { id: true },
      }),
      this.prisma.serviceAgreementAcceptance.findMany({
        where: { campaignId, ...(range ? { acceptedAt: range } : {}) },
        orderBy: { acceptedAt: 'asc' },
      }),
    ]);
    const rows = items.map((a) => [
      a.acceptedAt,
      a.fullName,
      a.documentType,
      a.documentNumber,
      a.version,
      a.bodySha256,
      a.ip,
      a.revokedAt ? 'REVOCADO' : a.templateId === active?.id ? 'VIGENTE' : 'SUPERADO',
      a.revokedAt,
      a.id,
    ]);
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_EXPORT_AGREEMENTS',
      resource: 'ServiceAgreementAcceptance',
      changes: { campaignId, ...filters, rows: rows.length },
    });
    return toCsv(AGREEMENTS_CSV_COLUMNS, rows);
  }
}
