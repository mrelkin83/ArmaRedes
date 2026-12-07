import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ROLES } from '../../shared/constants/permissions';

export interface ActivityActor {
  userId: string;
  role: string;
}

/** Roles con visibilidad y gestión total sobre la campaña. */
const FULL_ACCESS_ROLES: string[] = [
  ROLES.SUPER_ADMIN,
  ROLES.CAMPAIGN_ADMIN,
  ROLES.COMANDO_CENTRAL,
];
/** Roles con alcance jerárquico (propias + descendientes). */
const HIERARCHICAL_ROLES: string[] = [ROLES.LIDER_NODO, ROLES.COORDINADOR];
/** Roles que pueden aprobar/rechazar. */
export const APPROVER_ROLES: string[] = [...FULL_ACCESS_ROLES, ...HIERARCHICAL_ROLES];

/**
 * Reglas de autorización de actividades (el aislamiento por campaña lo da el
 * TenantGuard + el esquema del tenant; aquí se resuelve rol + jerarquía).
 */
@Injectable()
export class ActivityAccessService {
  constructor(private readonly prisma: PrismaService) {}

  isApproverRole(role: string): boolean {
    return APPROVER_ROLES.includes(role);
  }

  hasFullAccess(role: string): boolean {
    return FULL_ACCESS_ROLES.includes(role);
  }

  /** Editores totales (pueden editar/borrar actividades ajenas). */
  canManageAny(role: string): boolean {
    return this.hasFullAccess(role);
  }

  /** ¿`ancestorId` es ancestro estricto de `descendantId` en la jerarquía? */
  async isDescendant(ancestorId: string, descendantId: string): Promise<boolean> {
    if (ancestorId === descendantId) return false;
    const row = await this.prisma.userHierarchyClosure.findFirst({
      where: { ancestorId, descendantId, depth: { gt: 0 } },
      select: { ancestorId: true },
    });
    return !!row;
  }

  /** Puede ver la actividad: dueña, jerarquía o roles con acceso total/auditor. */
  async canView(actor: ActivityActor, activity: { userId: string }): Promise<boolean> {
    if (activity.userId === actor.userId) return true;
    if (this.hasFullAccess(actor.role) || actor.role === ROLES.AUDITOR) return true;
    if (HIERARCHICAL_ROLES.includes(actor.role)) {
      return this.isDescendant(actor.userId, activity.userId);
    }
    return false;
  }

  /** Puede aprobar/rechazar: nunca la propia; admins cualquiera; jerárquicos solo descendientes. */
  async canApprove(actor: ActivityActor, activity: { userId: string }): Promise<boolean> {
    if (!this.isApproverRole(actor.role)) return false;
    if (activity.userId === actor.userId) return false;
    if (this.hasFullAccess(actor.role)) return true;
    return this.isDescendant(actor.userId, activity.userId);
  }

  /** Lanza 403 con el mensaje adecuado si no puede aprobar. */
  async assertCanApprove(actor: ActivityActor, activity: { userId: string }): Promise<void> {
    if (!this.isApproverRole(actor.role)) {
      throw new ForbiddenException('No tienes permiso para aprobar actividades');
    }
    if (activity.userId === actor.userId) {
      throw new ForbiddenException('No puedes aprobar tu propia actividad');
    }
    if (!(await this.canApprove(actor, activity))) {
      throw new ForbiddenException('Esta actividad no pertenece a tu red');
    }
  }

  /** Filtro Prisma de las actividades que el actor puede VER. */
  visibleWhere(actor: ActivityActor): Record<string, unknown> {
    if (this.hasFullAccess(actor.role) || actor.role === ROLES.AUDITOR) return {};
    if (HIERARCHICAL_ROLES.includes(actor.role)) {
      return {
        OR: [
          { userId: actor.userId },
          {
            user: { descendantClosures: { some: { ancestorId: actor.userId, depth: { gt: 0 } } } },
          },
        ],
      };
    }
    return { userId: actor.userId };
  }

  /** Filtro Prisma de las actividades que el actor puede APROBAR. */
  approvableWhere(actor: ActivityActor): Record<string, unknown> {
    if (!this.isApproverRole(actor.role)) {
      // Condición imposible: ningún usuario tiene este id.
      return { userId: { in: [] } };
    }
    if (this.hasFullAccess(actor.role)) {
      return { userId: { not: actor.userId } };
    }
    return {
      userId: { not: actor.userId },
      user: { descendantClosures: { some: { ancestorId: actor.userId, depth: { gt: 0 } } } },
    };
  }
}
