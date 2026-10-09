import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { Role } from '@prisma/client';
import { canManageSubordinates } from '@/shared/constants/permissions';

/**
 * Service to manage user hierarchy and validate hierarchical permissions
 */
@Injectable()
export class HierarchyService {
  constructor(private prisma: PrismaService) {}

  /**
   * Check if user can manage another user based on hierarchy
   */
  async canManageUser(
    schemaName: string,
    managerId: string,
    targetUserId: string,
  ): Promise<boolean> {
    return this.prisma.withSchema(schemaName, async () => {
      // Get manager info
      const manager = await this.prisma.user.findUnique({
        where: { id: managerId },
        select: { role: true },
      });

      if (!manager) {
        return false;
      }

      // Check if role can manage subordinates
      if (!canManageSubordinates(manager.role)) {
        return false;
      }

      // La administración de la campaña gestiona a cualquier usuario, no sólo
      // a su descendencia: antes un CAMPAIGN_ADMIN podía crear usuarios pero no
      // editarlos ni eliminarlos, porque no eran sus reclutados.
      if (
        manager.role === Role.CAMPAIGN_ADMIN ||
        manager.role === Role.COMANDO_CENTRAL
      ) {
        return true;
      }

      // Check if target is a subordinate
      const isSubordinate = await this.prisma.userHierarchyClosure.findFirst({
        where: {
          ancestorId: managerId,
          descendantId: targetUserId,
          depth: { gt: 0 }, // Not self
        },
      });

      return !!isSubordinate;
    });
  }

  /**
   * Get all subordinates of a user
   */
  async getSubordinates(schemaName: string, userId: string, maxDepth?: number) {
    return this.prisma.withSchema(schemaName, async () => {
      const closures = await this.prisma.userHierarchyClosure.findMany({
        where: {
          ancestorId: userId,
          depth: maxDepth ? { lte: maxDepth, gt: 0 } : { gt: 0 },
        },
        include: {
          descendant: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              status: true,
              points: true,
              currentRank: true,
              hierarchyLevel: true,
              createdAt: true,
            },
          },
        },
        orderBy: {
          depth: 'asc',
        },
      });

      return closures.map((c) => ({
        ...c.descendant,
        depth: c.depth,
      }));
    });
  }

  /**
   * Get ancestors (chain of command) of a user
   */
  async getAncestors(schemaName: string, userId: string) {
    return this.prisma.withSchema(schemaName, async () => {
      const closures = await this.prisma.userHierarchyClosure.findMany({
        where: {
          descendantId: userId,
          depth: { gt: 0 },
        },
        include: {
          ancestor: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              hierarchyLevel: true,
            },
          },
        },
        orderBy: {
          depth: 'desc',
        },
      });

      return closures.map((c) => ({
        ...c.ancestor,
        depth: c.depth,
      }));
    });
  }

  /**
   * Get direct recruits (depth = 1)
   */
  async getDirectRecruits(schemaName: string, userId: string) {
    return this.prisma.withSchema(schemaName, async () => {
      return this.prisma.user.findMany({
        where: {
          recruitedBy: userId,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          points: true,
          currentRank: true,
          createdAt: true,
        },
      });
    });
  }

  /**
   * Build hierarchy tree structure
   */
  async getHierarchyTree(schemaName: string, rootUserId: string, maxDepth: number = 5) {
    return this.prisma.withSchema(schemaName, async () => {
      const subordinates = await this.getSubordinates(schemaName, rootUserId, maxDepth);

      // Build tree structure
      const tree = this.buildTree(rootUserId, subordinates);
      return tree;
    });
  }

  /**
   * Helper to build tree from flat array
   */
  private buildTree(rootId: string, subordinates: any[]) {
    const map = new Map();
    const tree: any[] = [];

    // Create map of all users
    subordinates.forEach((user) => {
      map.set(user.id, { ...user, children: [] });
    });

    // Build tree
    subordinates.forEach((user) => {
      const node = map.get(user.id);
      if (user.depth === 1) {
        tree.push(node);
      } else {
        // Find parent (user with depth - 1 that recruited this one)
        const parent = subordinates.find(
          (p) => p.id === user.recruitedBy && p.depth === user.depth - 1,
        );
        if (parent) {
          const parentNode = map.get(parent.id);
          if (parentNode) {
            parentNode.children.push(node);
          }
        }
      }
    });

    return tree;
  }

  /**
   * Create hierarchy closure entries for a new user
   */
  async createHierarchyClosures(
    schemaName: string,
    userId: string,
    recruiterId: string,
  ): Promise<void> {
    await this.prisma.withSchema(schemaName, async () => {
      // Self-reference (depth 0)
      await this.prisma.userHierarchyClosure.create({
        data: {
          ancestorId: userId,
          descendantId: userId,
          depth: 0,
        },
      });

      // Get all ancestors of the recruiter
      const recruiterAncestors = await this.prisma.userHierarchyClosure.findMany({
        where: { descendantId: recruiterId },
      });

      // Create closure entries for all ancestors
      for (const ancestor of recruiterAncestors) {
        await this.prisma.userHierarchyClosure.create({
          data: {
            ancestorId: ancestor.ancestorId,
            descendantId: userId,
            depth: ancestor.depth + 1,
          },
        });
      }
    });
  }

  /**
   * Calculate hierarchy level based on depth
   */
  async calculateHierarchyLevel(schemaName: string, userId: string): Promise<number> {
    return this.prisma.withSchema(schemaName, async () => {
      const maxDepth = await this.prisma.userHierarchyClosure.findFirst({
        where: {
          descendantId: userId,
          depth: { gt: 0 },
        },
        orderBy: {
          depth: 'desc',
        },
        select: {
          depth: true,
        },
      });

      return maxDepth?.depth || 0;
    });
  }

  /**
   * Validate if user can manage target based on hierarchy
   * Throws ForbiddenException if not allowed
   */
  async validateCanManage(
    schemaName: string,
    managerId: string,
    targetUserId: string,
  ): Promise<void> {
    const canManage = await this.canManageUser(schemaName, managerId, targetUserId);
    if (!canManage) {
      throw new ForbiddenException('You do not have permission to manage this user');
    }
  }
}
