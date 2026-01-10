import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

/**
 * 🔴 CONTRATO TÉCNICO: Servicio de Genealogía
 * Módulo central para visualización del Árbol de Poder
 */

export interface TreeNode {
  id: string;
  fullName: string;
  email: string;
  role: string;
  points: number;
  hierarchyLevel: number;
  totalDescendants: number;
  directChildren: number;
  children?: TreeNode[];
}

export interface GenealogyStats {
  totalDescendants: number;
  directChildren: number;
  maxDepth: number;
  totalPoints: number;
  activeMembers: number;
  growthRate: {
    daily: number;
    weekly: number;
    monthly: number;
  };
  branchStats: {
    strongest: {
      userId: string;
      fullName: string;
      descendants: number;
    } | null;
    weakest: {
      userId: string;
      fullName: string;
      descendants: number;
    } | null;
  };
}

@Injectable()
export class GenealogyService {
  constructor(private prisma: PrismaService) {}

  /**
   * 🔴 ENDPOINT PRINCIPAL: Obtener árbol genealógico completo de un usuario
   * Usa la closure table para queries eficientes
   */
  async getTree(campaignId: string, userId: string, maxDepth = 5): Promise<TreeNode> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        currentRank: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Obtener todos los descendientes usando closure table
    const descendants = await this.prisma.userHierarchyClosure.findMany({
      where: {
        ancestorId: userId,
        depth: { lte: maxDepth, gt: 0 }, // No incluir self (depth 0)
      },
      include: {
        descendant: {
          include: {
            currentRank: true,
          },
        },
      },
      orderBy: { depth: 'asc' },
    });

    // Contar hijos directos
    const directChildren = await this.prisma.user.count({
      where: { recruitedBy: userId },
    });

    // Construir nodo raíz
    const rootNode: TreeNode = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      points: user.points,
      hierarchyLevel: user.hierarchyLevel,
      totalDescendants: descendants.length,
      directChildren,
      children: [],
    };

    // Construir árbol recursivamente
    await this.buildTree(rootNode, descendants, maxDepth);

    return rootNode;
  }

  /**
   * Construir árbol recursivo desde los descendientes
   */
  private async buildTree(
    node: TreeNode,
    allDescendants: any[],
    maxDepth: number,
  ): Promise<void> {
    // Encontrar hijos directos de este nodo
    const directChildren = await this.prisma.user.findMany({
      where: { recruitedBy: node.id },
      include: { currentRank: true },
    });

    for (const child of directChildren) {
      // Contar descendientes de este hijo
      const childDescendants = allDescendants.filter(
        (d) => d.ancestorId === child.id && d.depth > 0,
      ).length;

      // Contar hijos directos del hijo
      const childDirectChildren = await this.prisma.user.count({
        where: { recruitedBy: child.id },
      });

      const childNode: TreeNode = {
        id: child.id,
        fullName: child.fullName,
        email: child.email,
        role: child.role,
        points: child.points,
        hierarchyLevel: child.hierarchyLevel,
        totalDescendants: childDescendants,
        directChildren: childDirectChildren,
        children: [],
      };

      node.children!.push(childNode);

      // Recursión solo si no hemos alcanzado la profundidad máxima
      if (child.hierarchyLevel - node.hierarchyLevel < maxDepth) {
        await this.buildTree(childNode, allDescendants, maxDepth);
      }
    }
  }

  /**
   * Obtener estadísticas genealógicas detalladas
   */
  async getStats(campaignId: string, userId: string): Promise<GenealogyStats> {
    // Total de descendientes (closure table)
    const totalDescendants = await this.prisma.userHierarchyClosure.count({
      where: {
        ancestorId: userId,
        depth: { gt: 0 },
      },
    });

    // Hijos directos
    const directChildren = await this.prisma.user.count({
      where: { recruitedBy: userId },
    });

    // Profundidad máxima del árbol
    const maxDepthRecord = await this.prisma.userHierarchyClosure.findFirst({
      where: { ancestorId: userId },
      orderBy: { depth: 'desc' },
      select: { depth: true },
    });
    const maxDepth = maxDepthRecord?.depth || 0;

    // Total de puntos en toda la red
    const descendants = await this.prisma.userHierarchyClosure.findMany({
      where: { ancestorId: userId },
      include: { descendant: true },
    });
    const totalPoints = descendants.reduce((sum, d) => sum + d.descendant.points, 0);

    // Miembros activos (con actividad en últimos 30 días)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activeMembers = await this.prisma.user.count({
      where: {
        id: {
          in: descendants.map((d) => d.descendantId),
        },
        lastActivityAt: {
          gte: thirtyDaysAgo,
        },
      },
    });

    // Tasa de crecimiento
    const growthRate = await this.calculateGrowthRate(userId);

    // Estadísticas de ramas (hijo directo con más/menos descendientes)
    const branchStats = await this.calculateBranchStats(userId);

    return {
      totalDescendants,
      directChildren,
      maxDepth,
      totalPoints,
      activeMembers,
      growthRate,
      branchStats,
    };
  }

  /**
   * Calcular tasa de crecimiento (nuevos descendientes)
   */
  private async calculateGrowthRate(userId: string) {
    const now = new Date();

    // Últimas 24 horas
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const daily = await this.prisma.user.count({
      where: {
        recruitedBy: userId,
        createdAt: { gte: oneDayAgo },
      },
    });

    // Últimos 7 días
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekly = await this.prisma.user.count({
      where: {
        recruitedBy: userId,
        createdAt: { gte: oneWeekAgo },
      },
    });

    // Últimos 30 días
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const monthly = await this.prisma.user.count({
      where: {
        recruitedBy: userId,
        createdAt: { gte: oneMonthAgo },
      },
    });

    return { daily, weekly, monthly };
  }

  /**
   * Calcular estadísticas de ramas (hijos directos)
   */
  private async calculateBranchStats(userId: string) {
    const directChildren = await this.prisma.user.findMany({
      where: { recruitedBy: userId },
      select: { id: true, fullName: true },
    });

    if (directChildren.length === 0) {
      return {
        strongest: null,
        weakest: null,
      };
    }

    // Contar descendientes de cada hijo
    const branchesWithCounts = await Promise.all(
      directChildren.map(async (child) => {
        const descendants = await this.prisma.userHierarchyClosure.count({
          where: {
            ancestorId: child.id,
            depth: { gt: 0 },
          },
        });

        return {
          userId: child.id,
          fullName: child.fullName,
          descendants,
        };
      }),
    );

    // Ordenar por descendientes
    branchesWithCounts.sort((a, b) => b.descendants - a.descendants);

    return {
      strongest: branchesWithCounts[0] || null,
      weakest: branchesWithCounts[branchesWithCounts.length - 1] || null,
    };
  }

  /**
   * Obtener ruta genealógica desde la raíz hasta un usuario
   */
  async getPath(userId: string): Promise<TreeNode[]> {
    const path: TreeNode[] = [];
    let currentUserId: string | null = userId;

    while (currentUserId) {
      const user = await this.prisma.user.findUnique({
        where: { id: currentUserId },
        include: { currentRank: true },
      });

      if (!user) break;

      // Contar descendientes
      const totalDescendants = await this.prisma.userHierarchyClosure.count({
        where: {
          ancestorId: user.id,
          depth: { gt: 0 },
        },
      });

      // Contar hijos directos
      const directChildren = await this.prisma.user.count({
        where: { recruitedBy: user.id },
      });

      path.unshift({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        points: user.points,
        hierarchyLevel: user.hierarchyLevel,
        totalDescendants,
        directChildren,
      });

      currentUserId = user.recruitedBy;
    }

    return path;
  }

  /**
   * Buscar usuarios en el árbol genealógico
   */
  async searchInTree(
    userId: string,
    query: string,
  ): Promise<{ user: TreeNode; path: TreeNode[] }[]> {
    // Obtener todos los descendientes
    const descendants = await this.prisma.userHierarchyClosure.findMany({
      where: {
        ancestorId: userId,
        depth: { gt: 0 },
      },
      include: {
        descendant: {
          include: { currentRank: true },
        },
      },
    });

    // Filtrar por query (nombre o email)
    const matches = descendants.filter(
      (d) =>
        d.descendant.fullName.toLowerCase().includes(query.toLowerCase()) ||
        d.descendant.email.toLowerCase().includes(query.toLowerCase()),
    );

    // Para cada match, obtener su path desde el usuario raíz
    const results = await Promise.all(
      matches.map(async (match) => {
        const user = match.descendant;

        // Contar descendientes
        const totalDescendants = await this.prisma.userHierarchyClosure.count({
          where: {
            ancestorId: user.id,
            depth: { gt: 0 },
          },
        });

        // Contar hijos directos
        const directChildren = await this.prisma.user.count({
          where: { recruitedBy: user.id },
        });

        const userNode: TreeNode = {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          points: user.points,
          hierarchyLevel: user.hierarchyLevel,
          totalDescendants,
          directChildren,
        };

        const path = await this.getPath(user.id);

        return { user: userNode, path };
      }),
    );

    return results;
  }
}
