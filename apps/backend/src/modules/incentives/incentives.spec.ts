import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { IncentivesSettingsService } from './incentives-settings.service';
import { WorkPointsService } from './work-points.service';
import { RedemptionsService } from './redemptions.service';
import { ExportService, REDEMPTIONS_CSV_COLUMNS, toCsv } from './export.service';
import { isForbiddenPaidCode } from './incentives.constants';

const CAMPAIGN = 'camp1';

function makePrisma() {
  const prisma: any = {
    incentiveSettings: { findUnique: jest.fn(), upsert: jest.fn(), update: jest.fn() },
    serviceAgreementTemplate: { findFirst: jest.fn() },
    activityType: { findUnique: jest.fn(), update: jest.fn() },
    activity: { findUnique: jest.fn() },
    workPointsLedger: { findUnique: jest.fn(), aggregate: jest.fn(), create: jest.fn() },
    incentiveItem: { findUnique: jest.fn(), updateMany: jest.fn(), update: jest.fn() },
    incentiveRedemption: {
      aggregate: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
    serviceAgreementAcceptance: { findMany: jest.fn() },
    user: { findMany: jest.fn() },
    $executeRaw: jest.fn().mockResolvedValue(0),
  };
  prisma.$transaction = jest.fn(async (cb: any) => cb(prisma));
  return prisma;
}

const audit = { createLog: jest.fn().mockResolvedValue(null) };

describe('isForbiddenPaidCode', () => {
  it('prohíbe RECRUIT_ y VOTE', () => {
    expect(isForbiddenPaidCode('RECRUIT_LEADER')).toBe(true);
    expect(isForbiddenPaidCode('VOTE_COMMITMENT')).toBe(true);
    expect(isForbiddenPaidCode('VOTE_INTENTION')).toBe(true);
    expect(isForbiddenPaidCode('DOOR_KNOCK')).toBe(false);
  });
});

describe('IncentivesSettingsService', () => {
  let prisma: any;
  let service: IncentivesSettingsService;
  beforeEach(() => {
    prisma = makePrisma();
    service = new IncentivesSettingsService(prisma, audit as any);
    prisma.incentiveSettings.findUnique.mockResolvedValue({
      id: 's1',
      campaignId: CAMPAIGN,
      enabled: false,
      blackoutStart: null,
      blackoutEnd: null,
      monthlyCapCOP: 300000,
    });
    prisma.incentiveSettings.update.mockImplementation(async ({ data }: any) => ({
      id: 's1',
      ...data,
    }));
  });

  it.each(['RECRUIT_LEADER', 'VOTE_COMMITMENT', 'VOTE_INTENTION'])(
    '%s no puede marcarse como pagable (400)',
    async (code) => {
      prisma.activityType.findUnique.mockResolvedValue({ id: 't1', code });
      await expect(
        service.setPaidWork('t1', 'admin', { isPaidWork: true, workPoints: 10 })
      ).rejects.toThrow(BadRequestException);
      expect(prisma.activityType.update).not.toHaveBeenCalled();
    }
  );

  it('permite marcar un tipo de trabajo de campo', async () => {
    prisma.activityType.findUnique.mockResolvedValue({ id: 't1', code: 'DOOR_KNOCK' });
    prisma.activityType.update.mockResolvedValue({
      id: 't1',
      code: 'DOOR_KNOCK',
      isPaidWork: true,
      workPoints: 10,
    });
    await service.setPaidWork('t1', 'admin', { isPaidWork: true, workPoints: 10 });
    expect(prisma.activityType.update).toHaveBeenCalled();
  });

  it('habilitar sin legalReviewConfirmed devuelve 400', async () => {
    await expect(service.update(CAMPAIGN, 'admin', { enabled: true })).rejects.toThrow(
      BadRequestException
    );
    await expect(
      service.update(CAMPAIGN, 'admin', { enabled: true, legalReviewConfirmed: false })
    ).rejects.toThrow(BadRequestException);
  });

  it('habilitar sin plantilla activa devuelve 400', async () => {
    prisma.serviceAgreementTemplate.findFirst.mockResolvedValue(null);
    await expect(
      service.update(CAMPAIGN, 'admin', { enabled: true, legalReviewConfirmed: true })
    ).rejects.toThrow(BadRequestException);
  });

  it('habilita guardando quién y cuándo confirmó', async () => {
    prisma.serviceAgreementTemplate.findFirst.mockResolvedValue({ id: 'tpl' });
    const res: any = await service.update(CAMPAIGN, 'admin', {
      enabled: true,
      legalReviewConfirmed: true,
    });
    expect(res.enabled).toBe(true);
    expect(res.legalReviewConfirmedBy).toBe('admin');
    expect(res.legalReviewConfirmedAt).toBeInstanceOf(Date);
  });
});

describe('WorkPointsService.onActivityApproved', () => {
  let prisma: any;
  let settings: any;
  let agreements: any;
  let service: WorkPointsService;

  const baseActivity = (over: any = {}) => ({
    id: 'a1',
    userId: 'u1',
    status: 'APPROVED',
    approvedBy: 'boss',
    latitude: 4.6,
    longitude: -74.0,
    completedAt: new Date('2026-06-01T10:00:00Z'),
    createdAt: new Date('2026-06-01T10:00:00Z'),
    activityType: { code: 'DOOR_KNOCK', name: 'Puerta a puerta', isPaidWork: true, workPoints: 10 },
    evidences: [{ id: 'e1', duplicateOfId: null, latitude: null, longitude: null }],
    ...over,
  });

  beforeEach(() => {
    prisma = makePrisma();
    settings = { get: jest.fn().mockResolvedValue({ enabled: true }) };
    agreements = { getValidAcceptance: jest.fn().mockResolvedValue({ id: 'acc1' }) };
    service = new WorkPointsService(prisma, audit as any, settings, agreements);
    prisma.activity.findUnique.mockResolvedValue(baseActivity());
    prisma.workPointsLedger.findUnique.mockResolvedValue(null);
    prisma.workPointsLedger.aggregate.mockResolvedValue({ _sum: { amount: 0 } });
    prisma.workPointsLedger.create.mockResolvedValue({ id: 'l1' });
  });

  it('otorga puntos cuando cumple todas las reglas', async () => {
    const res = await service.onActivityApproved('a1', CAMPAIGN);
    expect(res.awarded).toBe(10);
    expect(prisma.workPointsLedger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ amount: 10, balanceAfter: 10, activityId: 'a1' }),
      })
    );
  });

  it('acepta ubicación proveniente de la evidencia', async () => {
    prisma.activity.findUnique.mockResolvedValue(
      baseActivity({
        latitude: null,
        longitude: null,
        evidences: [{ id: 'e1', duplicateOfId: null, latitude: 4.6, longitude: -74 }],
      })
    );
    expect((await service.onActivityApproved('a1', CAMPAIGN)).awarded).toBe(10);
  });

  it.each([
    ['sin evidencia', { evidences: [] }],
    ['con evidencia duplicada', { evidences: [{ id: 'e1', duplicateOfId: 'x' }] }],
    [
      'sin ubicación',
      { latitude: null, longitude: null, evidences: [{ id: 'e1', duplicateOfId: null }] },
    ],
    ['tipo no pagable', { activityType: { code: 'DOOR_KNOCK', isPaidWork: false, workPoints: 0 } }],
    [
      'tipo prohibido',
      { activityType: { code: 'VOTE_COMMITMENT', isPaidWork: true, workPoints: 9 } },
    ],
    ['autoaprobada', { approvedBy: 'u1' }],
  ])('%s -> 0 puntos de trabajo', async (_name, over) => {
    prisma.activity.findUnique.mockResolvedValue(baseActivity(over));
    const res = await service.onActivityApproved('a1', CAMPAIGN);
    expect(res.awarded).toBe(0);
    expect(prisma.workPointsLedger.create).not.toHaveBeenCalled();
  });

  it('sin acuerdo vigente previo (o de versión anterior) -> 0 puntos', async () => {
    agreements.getValidAcceptance.mockResolvedValue(null);
    const res = await service.onActivityApproved('a1', CAMPAIGN);
    expect(res).toEqual({ awarded: 0, reason: 'NO_AGREEMENT_BEFORE_ACTIVITY' });
    expect(agreements.getValidAcceptance).toHaveBeenCalledWith(
      'u1',
      CAMPAIGN,
      new Date('2026-06-01T10:00:00Z')
    );
  });

  it('módulo deshabilitado -> 0 puntos', async () => {
    settings.get.mockResolvedValue({ enabled: false });
    expect((await service.onActivityApproved('a1', CAMPAIGN)).awarded).toBe(0);
  });

  it('es idempotente por actividad', async () => {
    prisma.workPointsLedger.findUnique.mockResolvedValue({ id: 'l1' });
    expect((await service.onActivityApproved('a1', CAMPAIGN)).awarded).toBe(0);
    expect(prisma.workPointsLedger.create).not.toHaveBeenCalled();
  });

  it('una carrera con violación de unicidad no duplica', async () => {
    prisma.workPointsLedger.create.mockRejectedValue({ code: 'P2002' });
    expect((await service.onActivityApproved('a1', CAMPAIGN)).awarded).toBe(0);
  });
});

describe('RedemptionsService', () => {
  let prisma: any;
  let settings: any;
  let agreements: any;
  let workPoints: WorkPointsService;
  let service: RedemptionsService;

  const item = (over: any = {}) => ({
    id: 'i1',
    campaignId: CAMPAIGN,
    active: true,
    name: 'Recarga',
    category: 'OPERATIONAL_SUPPORT',
    unitValueCOP: 20000,
    workPointsCost: 200,
    stock: 5,
    ...over,
  });

  beforeEach(() => {
    prisma = makePrisma();
    settings = {
      get: jest.fn().mockResolvedValue({ enabled: true, monthlyCapCOP: 300000 }),
      isBlackoutActive: jest.fn().mockReturnValue(false),
    };
    agreements = { getValidAcceptance: jest.fn().mockResolvedValue({ id: 'acc1' }) };
    workPoints = new WorkPointsService(prisma, audit as any, settings, agreements);
    service = new RedemptionsService(prisma, audit as any, settings, agreements, workPoints);
    prisma.incentiveItem.findUnique.mockResolvedValue(item());
    prisma.incentiveItem.updateMany.mockResolvedValue({ count: 1 });
    prisma.incentiveRedemption.aggregate.mockResolvedValue({ _sum: { unitValueCOP: 0 } });
    prisma.workPointsLedger.aggregate.mockResolvedValue({ _sum: { amount: 500 } });
    prisma.workPointsLedger.create.mockResolvedValue({ id: 'l1' });
    prisma.incentiveRedemption.create.mockResolvedValue({
      id: 'r1',
      itemName: 'Recarga',
      unitValueCOP: 20000,
      workPointsSpent: 200,
    });
  });

  it('canje válido: crea PENDING, descuenta stock y registra el hold', async () => {
    await service.request('u1', CAMPAIGN, 'i1');
    expect(prisma.incentiveItem.updateMany).toHaveBeenCalled();
    expect(prisma.workPointsLedger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: -200,
          balanceAfter: 300,
          reason: 'REDEMPTION_HOLD',
        }),
      })
    );
  });

  it('saldo insuficiente -> 400', async () => {
    prisma.workPointsLedger.aggregate.mockResolvedValue({ _sum: { amount: 50 } });
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(BadRequestException);
    expect(prisma.incentiveRedemption.create).not.toHaveBeenCalled();
  });

  it('sin stock -> 400', async () => {
    prisma.incentiveItem.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(BadRequestException);
  });

  it('sobre el tope mensual -> 400', async () => {
    prisma.incentiveRedemption.aggregate.mockResolvedValue({ _sum: { unitValueCOP: 290000 } });
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(/tope mensual/);
  });

  it('en blackout -> 400', async () => {
    settings.isBlackoutActive.mockReturnValue(true);
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(/bloquead/);
  });

  it('módulo deshabilitado -> 400', async () => {
    settings.get.mockResolvedValue({ enabled: false, monthlyCapCOP: 300000 });
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(BadRequestException);
  });

  it('sin acuerdo vigente -> 400', async () => {
    agreements.getValidAcceptance.mockResolvedValue(null);
    await expect(service.request('u1', CAMPAIGN, 'i1')).rejects.toThrow(/acuerdo/);
  });

  it('reject devuelve puntos y stock', async () => {
    prisma.incentiveRedemption.findUnique.mockResolvedValue({
      id: 'r1',
      campaignId: CAMPAIGN,
      userId: 'u1',
      itemId: 'i1',
      workPointsSpent: 200,
    });
    prisma.incentiveRedemption.updateMany.mockResolvedValue({ count: 1 });
    prisma.workPointsLedger.aggregate.mockResolvedValue({ _sum: { amount: 300 } });
    await service.reject({ userId: 'boss', role: 'CAMPAIGN_ADMIN' }, CAMPAIGN, 'r1', 'Sin soporte');
    expect(prisma.workPointsLedger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: 200,
          balanceAfter: 500,
          reason: 'REDEMPTION_REFUND',
        }),
      })
    );
    expect(prisma.incentiveItem.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { stock: { increment: 1 } } })
    );
  });

  it('no se puede aprobar el propio canje', async () => {
    prisma.incentiveRedemption.findUnique.mockResolvedValue({
      id: 'r1',
      campaignId: CAMPAIGN,
      userId: 'boss',
    });
    await expect(
      service.approve({ userId: 'boss', role: 'CAMPAIGN_ADMIN' }, CAMPAIGN, 'r1')
    ).rejects.toThrow(ForbiddenException);
  });

  it('un rol no autorizado no puede aprobar', async () => {
    await expect(
      service.approve({ userId: 'x', role: 'COORDINADOR' }, CAMPAIGN, 'r1')
    ).rejects.toThrow(ForbiddenException);
  });

  it('no se aprueba durante el blackout', async () => {
    prisma.incentiveRedemption.findUnique.mockResolvedValue({
      id: 'r1',
      campaignId: CAMPAIGN,
      userId: 'u1',
    });
    settings.isBlackoutActive.mockReturnValue(true);
    await expect(
      service.approve({ userId: 'boss', role: 'COMANDO_CENTRAL' }, CAMPAIGN, 'r1')
    ).rejects.toThrow(BadRequestException);
  });
});

describe('ExportService / CSV', () => {
  it('el CSV incluye BOM, separador ; y las columnas esperadas', () => {
    const csv = toCsv(REDEMPTIONS_CSV_COLUMNS, [['a;b', '=cmd']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split('\r\n')[0]).toBe(
      'fecha_entrega;fecha_solicitud;beneficiario;tipo_documento;documento;item;categoria;valor_cop;estado;acuerdo_version;acuerdo_aceptado_en;aprobado_por;entregado_por;id_canje'
    );
    expect(csv).toContain('"a;b";\'=cmd');
  });

  it('redemptionsCsv genera una fila por canje', async () => {
    const prisma = makePrisma();
    prisma.incentiveRedemption.findMany.mockResolvedValue([
      {
        id: 'r1',
        itemName: 'Recarga',
        category: 'OPERATIONAL_SUPPORT',
        unitValueCOP: 20000,
        status: 'DELIVERED',
        requestedAt: new Date('2026-06-01T00:00:00Z'),
        deliveredAt: new Date('2026-06-02T00:00:00Z'),
        reviewedById: 'boss',
        deliveredById: 'boss',
        agreementAcceptance: {
          fullName: 'Ana Pérez',
          documentType: 'CC',
          documentNumber: '123456',
          version: 1,
          acceptedAt: new Date('2026-05-30T00:00:00Z'),
        },
      },
    ]);
    prisma.user.findMany.mockResolvedValue([{ id: 'boss', fullName: 'Jefe' }]);
    const csv = await new ExportService(prisma, audit as any).redemptionsCsv(CAMPAIGN, 'boss', {});
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('Ana Pérez');
    expect(lines[1]).toContain('Jefe');
  });
});
