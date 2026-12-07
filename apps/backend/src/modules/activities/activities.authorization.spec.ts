import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivityAccessService } from './activity-access.service';
import { ActivityEvidenceService } from './activity-evidence.service';

describe('Autorización de actividades', () => {
  const prisma = {
    activity: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    activityEvidence: { count: jest.fn(), findMany: jest.fn() },
    userHierarchyClosure: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  };
  const notifications = { create: jest.fn() };
  const progression = { onPointsAwarded: jest.fn() };
  const storage = { save: jest.fn(), remove: jest.fn(), openStream: jest.fn() };
  let service: ActivitiesService;
  let evidence: ActivityEvidenceService;

  const coord = { userId: 'coord', role: 'COORDINADOR' };
  const activist = { userId: 'act', role: 'ACTIVISTA' };
  const pendingActivity = (userId: string) => ({
    id: 'a1',
    userId,
    status: 'PENDING',
    points: 10,
    title: 't',
    activityType: { name: 'n', code: 'C', requiresEvidence: false },
  });

  beforeEach(() => {
    jest.resetAllMocks();
    const access = new ActivityAccessService(prisma as any);
    service = new ActivitiesService(
      prisma as any,
      notifications as any,
      progression as any,
      access
    );
    evidence = new ActivityEvidenceService(prisma as any, storage as any, access);
    prisma.activity.findMany.mockResolvedValue([]);
    prisma.activity.count.mockResolvedValue(0);
    prisma.activity.update.mockResolvedValue({ id: 'a1' });
    prisma.$transaction.mockResolvedValue(10);
  });

  describe('aprobación', () => {
    it('autoaprobación -> 403', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('coord'));
      await expect(
        service.approveOrReject('a1', coord, 'c1', { action: 'APPROVE' } as any)
      ).rejects.toThrow('No puedes aprobar tu propia actividad');
      expect(prisma.activity.update).not.toHaveBeenCalled();
    });

    it('coordinador aprueba a un descendiente -> OK', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('act'));
      prisma.userHierarchyClosure.findFirst.mockResolvedValue({ ancestorId: 'coord' });
      await expect(
        service.approveOrReject('a1', coord, 'c1', { action: 'APPROVE' } as any)
      ).resolves.toBeDefined();
      expect(prisma.userHierarchyClosure.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { ancestorId: 'coord', descendantId: 'act', depth: { gt: 0 } },
        })
      );
      expect(prisma.activity.update).toHaveBeenCalled();
    });

    it('coordinador aprueba a un no-descendiente -> 403', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('otro'));
      prisma.userHierarchyClosure.findFirst.mockResolvedValue(null);
      await expect(
        service.approveOrReject('a1', coord, 'c1', { action: 'APPROVE' } as any)
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.activity.update).not.toHaveBeenCalled();
    });

    it('un activista no puede aprobar -> 403', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('otro'));
      await expect(
        service.approveOrReject('a1', activist, 'c1', { action: 'APPROVE' } as any)
      ).rejects.toThrow(ForbiddenException);
    });

    it('CAMPAIGN_ADMIN aprueba cualquier actividad ajena de la campaña', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('otro'));
      await expect(
        service.approveOrReject('a1', { userId: 'adm', role: 'CAMPAIGN_ADMIN' }, 'c1', {
          action: 'APPROVE',
        } as any)
      ).resolves.toBeDefined();
      expect(prisma.userHierarchyClosure.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('pending-approvals', () => {
    it('coordinador: solo descendientes y nunca las propias', async () => {
      await service.getPendingApprovals(coord, 20);
      const where = prisma.activity.findMany.mock.calls[0][0].where;
      expect(where.status).toBe('PENDING');
      expect(where.userId).toEqual({ not: 'coord' });
      expect(where.user.descendantClosures.some.ancestorId).toBe('coord');
    });

    it('rol no aprobador: condición imposible', async () => {
      await service.getPendingApprovals(activist, 20);
      expect(prisma.activity.findMany.mock.calls[0][0].where.userId).toEqual({ in: [] });
    });
  });

  describe('visibilidad', () => {
    it('activista no ve una actividad ajena (404)', async () => {
      prisma.activity.findUnique.mockResolvedValue({ ...pendingActivity('otro') });
      await expect(service.findOne(activist, 'a1')).rejects.toThrow(NotFoundException);
    });

    it('activista ve la suya', async () => {
      prisma.activity.findUnique.mockResolvedValue({ ...pendingActivity('act') });
      await expect(service.findOne(activist, 'a1')).resolves.toBeDefined();
    });

    it('AUDITOR ve cualquiera pero no puede editar ni borrar', async () => {
      const auditor = { userId: 'aud', role: 'AUDITOR' };
      prisma.activity.findUnique.mockResolvedValue({ ...pendingActivity('otro') });
      await expect(service.findOne(auditor, 'a1')).resolves.toBeDefined();
      await expect(service.update('a1', auditor, {} as any)).rejects.toThrow(ForbiddenException);
      await expect(service.remove('a1', auditor)).rejects.toThrow(ForbiddenException);
    });

    it('findAll de un activista se acota a sus propias actividades', async () => {
      await service.findAll(activist, { page: 1, limit: 20, search: 'x' } as any);
      const where = prisma.activity.findMany.mock.calls[0][0].where;
      expect(where.AND[0]).toEqual({ userId: 'act' });
      expect(where.AND).toHaveLength(2); // visibilidad + búsqueda
    });

    it('findAll de coordinador incluye propias y descendientes', async () => {
      await service.findAll(coord, { page: 1, limit: 20 } as any);
      const scope = prisma.activity.findMany.mock.calls[0][0].where.AND[0];
      expect(scope.OR[0]).toEqual({ userId: 'coord' });
      expect(scope.OR[1].user.descendantClosures.some.ancestorId).toBe('coord');
    });

    it('findAll de CAMPAIGN_ADMIN no restringe por usuario (toda la campaña)', async () => {
      await service.findAll({ userId: 'adm', role: 'CAMPAIGN_ADMIN' }, {
        page: 1,
        limit: 20,
      } as any);
      expect(prisma.activity.findMany.mock.calls[0][0].where.AND[0]).toEqual({});
    });
  });

  describe('edición y borrado', () => {
    it('otro usuario no puede editar ni borrar', async () => {
      prisma.activity.findUnique.mockResolvedValue(pendingActivity('otro'));
      await expect(service.update('a1', activist, {} as any)).rejects.toThrow(ForbiddenException);
      await expect(service.remove('a1', activist)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('evidencias', () => {
    it('coordinador no ve evidencia de alguien fuera de su red', async () => {
      prisma.activity.findUnique.mockResolvedValue({ userId: 'otro' });
      prisma.userHierarchyClosure.findFirst.mockResolvedValue(null);
      await expect(evidence.list('a1', 'c1', coord)).rejects.toThrow(ForbiddenException);
    });

    it('coordinador ve evidencia de un descendiente', async () => {
      prisma.activity.findUnique.mockResolvedValue({ userId: 'act' });
      prisma.userHierarchyClosure.findFirst.mockResolvedValue({ ancestorId: 'coord' });
      prisma.activityEvidence.findMany.mockResolvedValue([]);
      await expect(evidence.list('a1', 'c1', coord)).resolves.toEqual([]);
    });
  });
});
