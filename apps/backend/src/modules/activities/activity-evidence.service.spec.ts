import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { createHash } from 'crypto';
import { ActivityEvidenceService, EVIDENCE_MAX_SIZE_BYTES } from './activity-evidence.service';
import { ActivitiesService } from './activities.service';
import { ActivityAccessService } from './activity-access.service';

// Firma JPEG mínima válida (magic bytes) seguida de contenido arbitrario.
const jpeg = (extra = 'a') =>
  Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(extra)]);

const makeFile = (overrides: Partial<{ buffer: Buffer; mimetype: string; size: number }> = {}) => {
  const buffer = overrides.buffer ?? jpeg();
  return {
    buffer,
    originalname: 'foto.jpg',
    mimetype: overrides.mimetype ?? 'image/jpeg',
    size: overrides.size ?? buffer.length,
  };
};

describe('ActivityEvidenceService', () => {
  const prisma = {
    activity: { findUnique: jest.fn() },
    userHierarchyClosure: { findFirst: jest.fn() },
    activityEvidence: {
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };
  const storage = { save: jest.fn(), remove: jest.fn(), openStream: jest.fn() };
  let service: ActivityEvidenceService;
  const owner = { userId: 'u1', role: 'ACTIVISTA' };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new ActivityEvidenceService(
      prisma as any,
      storage as any,
      new ActivityAccessService(prisma as any)
    );
    prisma.activity.findUnique.mockResolvedValue({ id: 'a1', userId: 'u1', status: 'PENDING' });
    prisma.activityEvidence.count.mockResolvedValue(0);
    prisma.activityEvidence.findFirst.mockResolvedValue(null);
    storage.save.mockResolvedValue('evidence/c1/x.jpg');
    prisma.activityEvidence.create.mockImplementation(async ({ data }: any) => ({
      id: 'e1',
      createdAt: new Date(),
      ...data,
    }));
  });

  describe('validación de archivo', () => {
    it('rechaza tipos no permitidos', async () => {
      await expect(
        service.upload('a1', 'c1', owner, makeFile({ mimetype: 'application/pdf' }), {})
      ).rejects.toThrow(/Tipo de archivo no permitido/);
    });

    it('rechaza archivos de más de 8 MB', async () => {
      await expect(
        service.upload('a1', 'c1', owner, makeFile({ size: EVIDENCE_MAX_SIZE_BYTES + 1 }), {})
      ).rejects.toThrow(/8 MB/);
    });

    it('rechaza contenido que no coincide con el MIME declarado', async () => {
      await expect(
        service.upload(
          'a1',
          'c1',
          owner,
          makeFile({ buffer: Buffer.from('no soy una imagen') }),
          {}
        )
      ).rejects.toThrow(/imagen válida/);
    });

    it('rechaza si no hay archivo', async () => {
      await expect(service.upload('a1', 'c1', owner, undefined, {})).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('permisos y límites', () => {
    it('solo el dueño puede subir', async () => {
      await expect(
        service.upload('a1', 'c1', { userId: 'otro', role: 'COORDINADOR' }, makeFile(), {})
      ).rejects.toThrow(ForbiddenException);
    });

    it('rechaza si la actividad no está pendiente', async () => {
      prisma.activity.findUnique.mockResolvedValue({ id: 'a1', userId: 'u1', status: 'APPROVED' });
      await expect(service.upload('a1', 'c1', owner, makeFile(), {})).rejects.toThrow(/pendientes/);
    });

    it('rechaza más de 5 evidencias', async () => {
      prisma.activityEvidence.count.mockResolvedValue(5);
      await expect(service.upload('a1', 'c1', owner, makeFile(), {})).rejects.toThrow(/Máximo 5/);
    });
  });

  describe('detección de duplicados', () => {
    it('marca duplicateOfId si el hash existe en otra actividad de la campaña', async () => {
      prisma.activityEvidence.findFirst.mockResolvedValue({ id: 'prev' });
      const file = makeFile();
      const result = await service.upload('a1', 'c1', owner, file, {});

      const expectedHash = createHash('sha256').update(file.buffer).digest('hex');
      expect(prisma.activityEvidence.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { sha256: expectedHash, campaignId: 'c1', activityId: { not: 'a1' } },
        })
      );
      expect(result.duplicateOfId).toBe('prev');
      expect(result.sha256).toBe(expectedHash);
    });

    it('no marca duplicado cuando el hash es nuevo', async () => {
      const result = await service.upload('a1', 'c1', owner, makeFile(), {
        latitude: 6.2,
        longitude: -75.5,
      });
      expect(result.duplicateOfId ?? null).toBeNull();
      expect(result.latitude).toBe(6.2);
    });
  });
});

describe('ActivitiesService.approveOrReject con evidencia', () => {
  const prisma = {
    activity: { findUnique: jest.fn(), update: jest.fn() },
    activityEvidence: { count: jest.fn() },
    userHierarchyClosure: { findFirst: jest.fn() },
  };
  const notifications = { create: jest.fn() };
  const progression = { onPointsAwarded: jest.fn() };
  let service: ActivitiesService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new ActivitiesService(
      prisma as any,
      notifications as any,
      progression as any,
      new ActivityAccessService(prisma as any)
    );
    prisma.activity.findUnique.mockResolvedValue({
      id: 'a1',
      userId: 'u1',
      status: 'PENDING',
      points: 10,
      title: 't',
      activityType: { name: 'n', code: 'C', requiresEvidence: true },
    });
  });

  it('falla con 400 si el tipo requiere evidencia y no hay ninguna', async () => {
    prisma.activityEvidence.count.mockResolvedValue(0);
    await expect(
      service.approveOrReject('a1', { userId: 'boss', role: 'CAMPAIGN_ADMIN' }, 'c1', {
        action: 'APPROVE',
      } as any)
    ).rejects.toThrow('La actividad requiere evidencia');
    expect(prisma.activity.update).not.toHaveBeenCalled();
  });
});
