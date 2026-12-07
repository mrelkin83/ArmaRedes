import { createHash } from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ActivityStatus, EvidenceType } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ROLES } from '../../shared/constants/permissions';
import { EvidenceStorageService } from './evidence-storage.service';
import { UploadEvidenceDto } from './dto';

export interface UploadedEvidenceFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export const EVIDENCE_MAX_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
export const EVIDENCE_MAX_PER_ACTIVITY = 5;
export const EVIDENCE_ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/** Roles que pueden ver las evidencias de actividades ajenas (aprobadores). */
const APPROVER_ROLES: string[] = [
  ROLES.SUPER_ADMIN,
  ROLES.CAMPAIGN_ADMIN,
  ROLES.COMANDO_CENTRAL,
  ROLES.LIDER_NODO,
  ROLES.COORDINADOR,
];

export interface EvidenceActor {
  userId: string;
  role: string;
}

/** Comprueba la firma real del archivo (magic bytes) contra el MIME declarado. */
export function matchesMagicBytes(buffer: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') {
    return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buffer.length > 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  if (mime === 'image/webp') {
    return (
      buffer.length > 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

@Injectable()
export class ActivityEvidenceService {
  private readonly logger = new Logger(ActivityEvidenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: EvidenceStorageService
  ) {}

  /** Valida tipo, tamaño y firma real del archivo. */
  validateFile(file: UploadedEvidenceFile | undefined): asserts file is UploadedEvidenceFile {
    if (!file || !file.buffer) {
      throw new BadRequestException('No se recibió ningún archivo');
    }
    if (!EVIDENCE_ALLOWED_MIME[file.mimetype]) {
      throw new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}. Use JPG, PNG o WEBP.`
      );
    }
    if (file.size > EVIDENCE_MAX_SIZE_BYTES || file.buffer.length > EVIDENCE_MAX_SIZE_BYTES) {
      throw new BadRequestException('La imagen supera el límite de 8 MB');
    }
    if (!matchesMagicBytes(file.buffer, file.mimetype)) {
      throw new BadRequestException('El contenido del archivo no corresponde a una imagen válida');
    }
  }

  async upload(
    activityId: string,
    campaignId: string,
    actor: EvidenceActor,
    file: UploadedEvidenceFile | undefined,
    meta: UploadEvidenceDto
  ) {
    this.validateFile(file);

    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      select: { id: true, userId: true, status: true },
    });
    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }
    if (activity.userId !== actor.userId) {
      throw new ForbiddenException('Solo el dueño de la actividad puede subir evidencias');
    }
    if (activity.status !== ActivityStatus.PENDING) {
      throw new BadRequestException('Solo se puede subir evidencia a actividades pendientes');
    }

    const existing = await this.prisma.activityEvidence.count({ where: { activityId } });
    if (existing >= EVIDENCE_MAX_PER_ACTIVITY) {
      throw new BadRequestException(`Máximo ${EVIDENCE_MAX_PER_ACTIVITY} evidencias por actividad`);
    }

    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    // Misma foto ya usada en OTRA actividad de la campaña: se guarda igual pero se marca.
    const duplicate = await this.prisma.activityEvidence.findFirst({
      where: { sha256, campaignId, activityId: { not: activityId } },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    const storageKey = await this.storage.save(
      campaignId,
      file.buffer,
      EVIDENCE_ALLOWED_MIME[file.mimetype]
    );

    try {
      const evidence = await this.prisma.activityEvidence.create({
        data: {
          activityId,
          campaignId,
          userId: actor.userId,
          type: EvidenceType.PHOTO,
          storageKey,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          sha256,
          latitude: meta.latitude,
          longitude: meta.longitude,
          accuracyMeters: meta.accuracy,
          capturedAt: meta.capturedAt ? new Date(meta.capturedAt) : undefined,
          duplicateOfId: duplicate?.id,
        },
      });

      if (duplicate) {
        this.logger.warn(
          `Evidencia ${evidence.id} duplicada de ${duplicate.id} (usuario ${actor.userId})`
        );
      }

      return this.serialize(evidence, campaignId);
    } catch (error) {
      await this.storage.remove(storageKey);
      throw error;
    }
  }

  async list(activityId: string, campaignId: string, actor: EvidenceActor) {
    await this.assertCanView(activityId, actor);

    const evidences = await this.prisma.activityEvidence.findMany({
      where: { activityId },
      orderBy: { createdAt: 'asc' },
    });

    return evidences.map((e) => this.serialize(e, campaignId));
  }

  async getFile(activityId: string, evidenceId: string, actor: EvidenceActor) {
    await this.assertCanView(activityId, actor);

    const evidence = await this.prisma.activityEvidence.findFirst({
      where: { id: evidenceId, activityId },
    });
    if (!evidence) {
      throw new NotFoundException('Evidencia no encontrada');
    }

    return { stream: this.storage.openStream(evidence.storageKey), mimeType: evidence.mimeType };
  }

  private async assertCanView(activityId: string, actor: EvidenceActor): Promise<void> {
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
      select: { userId: true },
    });
    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }
    if (activity.userId !== actor.userId && !APPROVER_ROLES.includes(actor.role)) {
      throw new ForbiddenException('No tienes permiso para ver estas evidencias');
    }
  }

  private serialize(
    e: {
      id: string;
      activityId: string;
      type: EvidenceType;
      mimeType: string;
      sizeBytes: number;
      sha256: string;
      latitude: number | null;
      longitude: number | null;
      accuracyMeters: number | null;
      capturedAt: Date | null;
      duplicateOfId: string | null;
      createdAt: Date;
    },
    campaignId: string
  ) {
    return {
      id: e.id,
      activityId: e.activityId,
      type: e.type,
      mimeType: e.mimeType,
      sizeBytes: e.sizeBytes,
      sha256: e.sha256,
      latitude: e.latitude,
      longitude: e.longitude,
      accuracyMeters: e.accuracyMeters,
      capturedAt: e.capturedAt,
      duplicateOfId: e.duplicateOfId,
      createdAt: e.createdAt,
      url: `/campaigns/${campaignId}/activities/${e.activityId}/evidence/${e.id}/file`,
    };
  }
}
