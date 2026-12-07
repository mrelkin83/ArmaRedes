import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  CreateActivityDto,
  UpdateActivityDto,
  ApproveActivityDto,
  ActivityFiltersDto,
  ApprovalAction,
} from './dto';
import { ActivityStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationChannel } from '../notifications/dto/create-notification.dto';
import { ProgressionService } from '../gamification/services/progression.service';
import { ActivityAccessService, ActivityActor } from './activity-access.service';
import { WorkPointsService } from '../incentives/work-points.service';

@Injectable()
export class ActivitiesService {
  private readonly logger = new Logger(ActivitiesService.name);

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private progressionService: ProgressionService,
    private access: ActivityAccessService,
    @Optional() private workPointsService?: WorkPointsService
  ) {}

  /**
   * Obtener todos los tipos de actividades activos de una campaña
   */
  async getActivityTypes(_campaignId: string) {
    return this.prisma.activityType.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  /**
   * Crear una nueva actividad
   */
  async create(userId: string, createActivityDto: CreateActivityDto, campaignId?: string) {
    // Verificar que el tipo de actividad existe y está activo
    const activityType = await this.prisma.activityType.findUnique({
      where: { id: createActivityDto.activityTypeId },
    });

    if (!activityType || !activityType.isActive) {
      throw new NotFoundException('Tipo de actividad no encontrado o inactivo');
    }

    // La evidencia (foto + GPS) se sube DESPUÉS de crear la actividad, por el
    // endpoint POST .../:id/evidence; se exige al aprobar (ver approveOrReject).

    // Determinar puntos (usar los del DTO o los del tipo de actividad)
    const points = createActivityDto.points ?? activityType.points;

    // Estado inicial: PENDING si requiere aprobación O evidencia. Un tipo que
    // exige evidencia nunca se auto-aprueba: los puntos (y el pago por trabajo
    // verificado) solo se otorgan cuando un aprobador revisa la evidencia.
    const needsReview = activityType.requiresApproval || activityType.requiresEvidence;
    const initialStatus = needsReview ? ActivityStatus.PENDING : ActivityStatus.APPROVED;

    // Crear la actividad
    const activity = await this.prisma.activity.create({
      data: {
        userId,
        activityTypeId: createActivityDto.activityTypeId,
        territoryId: createActivityDto.territoryId,
        title: createActivityDto.title,
        description: createActivityDto.description,
        points,
        evidence: createActivityDto.evidence,
        location: createActivityDto.location,
        latitude: createActivityDto.latitude,
        longitude: createActivityDto.longitude,
        locationAccuracy: createActivityDto.locationAccuracy,
        metadata: createActivityDto.metadata,
        status: initialStatus,
      },
      include: {
        activityType: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        territory: true,
      },
    });

    // Si no requiere aprobación ni evidencia, otorgar puntos inmediatamente
    if (!needsReview) {
      await this.awardPoints(activity.id, userId, points, activityType.name);
      await this.notifyProgression(userId, campaignId, {
        amount: points,
        activityId: activity.id,
        activityTypeCode: activityType.code,
      });
    }

    return activity;
  }

  /**
   * Listar actividades con filtros y paginación
   */
  async findAll(actor: ActivityActor, filters: ActivityFiltersDto) {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      activityTypeId,
      userId,
      territoryId,
      dateFrom,
      dateTo,
    } = filters;

    const skip = (page - 1) * limit;

    // Construir condiciones where (siempre acotadas al alcance del actor)
    const where: any = { AND: [this.access.visibleWhere(actor)] };

    if (status) {
      where.status = status;
    }

    if (activityTypeId) {
      where.activityTypeId = activityTypeId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (territoryId) {
      where.territoryId = territoryId;
    }

    if (dateFrom || dateTo) {
      where.completedAt = {};
      if (dateFrom) {
        where.completedAt.gte = new Date(dateFrom);
      }
      if (dateTo) {
        where.completedAt.lte = new Date(dateTo);
      }
    }

    if (search) {
      where.AND.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    // Ejecutar consulta con paginación
    const [activities, total] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { completedAt: 'desc' },
        include: {
          activityType: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
          territory: true,
          approver: {
            select: {
              id: true,
              fullName: true,
            },
          },
          _count: { select: { evidences: true } },
          // Para advertir al aprobador si no habrá puntos de trabajo (incentivos)
          evidences: {
            select: { id: true, duplicateOfId: true, latitude: true, longitude: true },
          },
        },
      }),
      this.prisma.activity.count({ where }),
    ]);

    return {
      data: activities,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Obtener una actividad por ID
   */
  async findOne(actor: ActivityActor, id: string) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        activityType: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            points: true,
            currentRank: true,
          },
        },
        territory: true,
        approver: {
          select: {
            id: true,
            fullName: true,
            role: true,
          },
        },
        pointsTransaction: true,
        _count: { select: { evidences: true } },
      },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    // 404 (no 403) para no revelar la existencia de actividades fuera del alcance
    if (!(await this.access.canView(actor, activity))) {
      throw new NotFoundException('Actividad no encontrada');
    }

    return activity;
  }

  /**
   * Actualizar una actividad (solo si está pendiente)
   */
  async update(id: string, actor: ActivityActor, updateActivityDto: UpdateActivityDto) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    // Solo el creador (o administradores) puede editar y solo si está pendiente
    if (activity.userId !== actor.userId && !this.access.canManageAny(actor.role)) {
      throw new ForbiddenException('No tienes permiso para editar esta actividad');
    }

    if (activity.status !== ActivityStatus.PENDING) {
      throw new BadRequestException('Solo se pueden editar actividades pendientes');
    }

    return this.prisma.activity.update({
      where: { id },
      data: updateActivityDto,
      include: {
        activityType: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        territory: true,
      },
    });
  }

  /**
   * Eliminar una actividad (soft delete)
   */
  async remove(id: string, actor: ActivityActor) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    // Solo el creador (o administradores) puede eliminar y solo si no está aprobada
    if (activity.userId !== actor.userId && !this.access.canManageAny(actor.role)) {
      throw new ForbiddenException('No tienes permiso para eliminar esta actividad');
    }

    if (activity.status === ActivityStatus.APPROVED) {
      throw new BadRequestException('No se pueden eliminar actividades aprobadas');
    }

    return this.prisma.activity.delete({
      where: { id },
    });
  }

  /**
   * Aprobar o rechazar una actividad
   */
  async approveOrReject(
    id: string,
    approver: ActivityActor,
    campaignId: string,
    approveActivityDto: ApproveActivityDto
  ) {
    const activity = await this.prisma.activity.findUnique({
      where: { id },
      include: {
        user: true,
        activityType: true,
      },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    await this.access.assertCanApprove(approver, activity);
    const approverId = approver.userId;

    if (
      activity.status !== ActivityStatus.PENDING &&
      activity.status !== ActivityStatus.IN_REVIEW
    ) {
      throw new BadRequestException('Esta actividad ya fue procesada');
    }

    const { action, rejectionReason } = approveActivityDto;

    if (action === ApprovalAction.APPROVE) {
      if (activity.activityType.requiresEvidence) {
        const evidenceCount = await this.prisma.activityEvidence.count({
          where: { activityId: id },
        });
        if (evidenceCount < 1) {
          throw new BadRequestException('La actividad requiere evidencia');
        }
      }

      // Aprobar y otorgar puntos
      const updatedActivity = await this.prisma.activity.update({
        where: { id },
        data: {
          status: ActivityStatus.APPROVED,
          approvedBy: approverId,
          approvedAt: new Date(),
        },
        include: {
          activityType: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
          territory: true,
          approver: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      });

      // Otorgar puntos
      await this.awardPoints(
        activity.id,
        activity.userId,
        activity.points,
        activity.activityType.name
      );
      await this.notifyProgression(activity.userId, campaignId, {
        amount: activity.points,
        activityId: activity.id,
        activityTypeCode: activity.activityType.code,
      });

      // Puntos de trabajo (incentivos): libro separado; un fallo nunca rompe la aprobación
      try {
        await this.workPointsService?.onActivityApproved(activity.id, campaignId);
      } catch (error: any) {
        this.logger.error(`No se pudieron otorgar puntos de trabajo: ${error?.message}`);
      }

      // Crear notificación de actividad aprobada
      await this.notificationsService.create(campaignId, {
        userId: activity.userId,
        type: 'ACTIVITY_APPROVED' as any,
        title: 'Actividad Aprobada',
        message: `Tu actividad "${activity.title}" ha sido aprobada y has ganado ${activity.points} puntos.`,
        channels: [NotificationChannel.IN_APP],
        actionUrl: `/actividades/${activity.id}`,
        data: {
          activityId: activity.id,
          points: activity.points,
          activityType: activity.activityType.name,
        },
      });

      return updatedActivity;
    } else {
      // Rechazar
      if (!rejectionReason) {
        throw new BadRequestException('Debe proporcionar una razón de rechazo');
      }

      const rejectedActivity = await this.prisma.activity.update({
        where: { id },
        data: {
          status: ActivityStatus.REJECTED,
          approvedBy: approverId,
          approvedAt: new Date(),
          rejectionReason,
        },
        include: {
          activityType: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
          territory: true,
          approver: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      });

      // Crear notificación de actividad rechazada
      await this.notificationsService.create(campaignId, {
        userId: activity.userId,
        type: 'ACTIVITY_REJECTED' as any,
        title: 'Actividad Rechazada',
        message: `Tu actividad "${activity.title}" ha sido rechazada. Razón: ${rejectionReason}`,
        channels: [NotificationChannel.IN_APP],
        actionUrl: `/actividades/${activity.id}`,
        data: {
          activityId: activity.id,
          rejectionReason,
          activityType: activity.activityType.name,
        },
      });

      return rejectedActivity;
    }
  }

  /**
   * Obtener estadísticas de actividades
   */
  async getStats(actor: ActivityActor, userId?: string, territoryId?: string) {
    const where: any = { AND: [this.access.visibleWhere(actor)] };
    if (userId) where.userId = userId;
    if (territoryId) where.territoryId = territoryId;

    const [total, pending, approved, rejected, totalPoints] = await Promise.all([
      this.prisma.activity.count({ where }),
      this.prisma.activity.count({
        where: { ...where, status: ActivityStatus.PENDING },
      }),
      this.prisma.activity.count({
        where: { ...where, status: ActivityStatus.APPROVED },
      }),
      this.prisma.activity.count({
        where: { ...where, status: ActivityStatus.REJECTED },
      }),
      this.prisma.activity.aggregate({
        where: { ...where, status: ActivityStatus.APPROVED },
        _sum: { points: true },
      }),
    ]);

    // Actividades por tipo
    const byType = await this.prisma.activity.groupBy({
      by: ['activityTypeId'],
      where: { ...where, status: ActivityStatus.APPROVED },
      _count: true,
      _sum: { points: true },
    });

    // Obtener nombres de tipos de actividad
    const activityTypes = await this.prisma.activityType.findMany({
      where: {
        id: { in: byType.map((t) => t.activityTypeId) },
      },
      select: { id: true, name: true, icon: true, color: true },
    });

    const byTypeWithDetails = byType.map((item) => {
      const type = activityTypes.find((t) => t.id === item.activityTypeId);
      return {
        activityType: type,
        count: item._count,
        totalPoints: item._sum.points || 0,
      };
    });

    return {
      total,
      pending,
      approved,
      rejected,
      totalPoints: totalPoints._sum.points || 0,
      byType: byTypeWithDetails,
    };
  }

  /**
   * Obtener actividades pendientes de aprobación
   */
  async getPendingApprovals(approver: ActivityActor, limit: number = 20) {
    return this.prisma.activity.findMany({
      where: {
        status: ActivityStatus.PENDING,
        ...this.access.approvableWhere(approver),
      },
      take: limit,
      orderBy: { createdAt: 'asc' },
      include: {
        activityType: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        territory: true,
        _count: { select: { evidences: true } },
      },
    });
  }

  /**
   * Otorgar puntos por actividad (método privado).
   * El incremento es atómico y el balance de la transacción es el valor resultante.
   */
  private async awardPoints(activityId: string, userId: string, points: number, reason: string) {
    const newBalance = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          points: { increment: points },
          totalActivities: { increment: 1 },
          lastActivityAt: new Date(),
        },
        select: { points: true },
      });

      await tx.pointsTransaction.create({
        data: {
          userId,
          activityId,
          amount: points,
          balance: updated.points,
          type: 'ACTIVITY_APPROVED',
          description: `Actividad completada: ${reason}`,
        },
      });

      return updated.points;
    });

    return { points, newBalance };
  }

  /**
   * Dispara la progresión (racha, misiones, rango, insignias).
   * Un fallo aquí nunca debe romper el registro de la actividad.
   */
  private async notifyProgression(
    userId: string,
    campaignId: string | undefined,
    info: { amount: number; activityId: string; activityTypeCode: string }
  ): Promise<void> {
    try {
      await this.progressionService.onPointsAwarded(userId, campaignId, info);
    } catch (error: any) {
      this.logger.error(`Error en la progresión del usuario ${userId}: ${error?.message}`);
    }
  }
}
