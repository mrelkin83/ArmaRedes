import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AddRecruitDto } from './dto';

@Injectable()
export class NetworkService {
  constructor(private prisma: PrismaService) {}

  /**
   * Add a recruit relationship and update closure table
   */
  async addRecruit(addRecruitDto: AddRecruitDto) {
    const { recruiterId, recruitedId } = addRecruitDto;

    // Verify both users exist
    const [recruiter, recruited] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: recruiterId } }),
      this.prisma.user.findUnique({ where: { id: recruitedId } }),
    ]);

    if (!recruiter) throw new NotFoundException('Recruiter not found');
    if (!recruited) throw new NotFoundException('Recruited user not found');
    if (recruited.recruitedBy) {
      throw new BadRequestException('User already has a recruiter');
    }

    // Update user's recruitedBy field
    await this.prisma.user.update({
      where: { id: recruitedId },
      data: {
        recruitedBy: recruiterId,
        hierarchyLevel: recruiter.hierarchyLevel + 1,
      },
    });

    // Update closure table
    await this.updateClosureTable(recruiterId, recruitedId);

    return { message: 'Recruit added successfully' };
  }

  /**
   * Get direct recruits of a user
   */
  async getDirectRecruits(userId: string) {
    return this.prisma.user.findMany({
      where: { recruitedBy: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        points: true,
        hierarchyLevel: true,
        createdAt: true,
        totalActivities: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get entire downline network (all descendants)
   */
  async getDownlineNetwork(userId: string, maxDepth?: number) {
    const whereClause: any = { ancestorId: userId };
    if (maxDepth) {
      whereClause.depth = { lte: maxDepth };
    }

    const closures = await this.prisma.userHierarchyClosure.findMany({
      where: whereClause,
      include: {
        descendant: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            points: true,
            hierarchyLevel: true,
            totalActivities: true,
            recruitedBy: true,
          },
        },
      },
      orderBy: { depth: 'asc' },
    });

    return closures.map((c) => ({
      ...c.descendant,
      depth: c.depth,
    }));
  }

  /**
   * Get upline chain (all ancestors)
   */
  async getUplineChain(userId: string) {
    const closures = await this.prisma.userHierarchyClosure.findMany({
      where: { descendantId: userId },
      include: {
        ancestor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            hierarchyLevel: true,
          },
        },
      },
      orderBy: { depth: 'desc' },
    });

    return closures.map((c) => ({
      ...c.ancestor,
      depth: c.depth,
    }));
  }

  /**
   * Get network statistics for a user
   */
  async getNetworkStats(userId: string) {
    const [directRecruits, allDownline, upline] = await Promise.all([
      this.prisma.user.count({ where: { recruitedBy: userId } }),
      this.prisma.userHierarchyClosure.count({ where: { ancestorId: userId } }),
      this.prisma.userHierarchyClosure.count({ where: { descendantId: userId } }),
    ]);

    // Get depth distribution
    const depthDistribution = await this.prisma.userHierarchyClosure.groupBy({
      by: ['depth'],
      where: { ancestorId: userId },
      _count: { depth: true },
      orderBy: { depth: 'asc' },
    });

    // Get active recruits (users with activities in last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activeDownline = await this.prisma.userHierarchyClosure.count({
      where: {
        ancestorId: userId,
        descendant: {
          lastActivityAt: {
            gte: thirtyDaysAgo,
          },
        },
      },
    });

    return {
      directRecruits,
      totalDownline: allDownline,
      uplineDepth: upline,
      activeDownline,
      depthDistribution: depthDistribution.map((d) => ({
        level: d.depth,
        count: d._count.depth,
      })),
    };
  }

  /**
   * Get network tree (hierarchical structure)
   */
  async getNetworkTree(userId: string, maxDepth: number = 3) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        points: true,
        hierarchyLevel: true,
        totalActivities: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const tree = await this.buildTree(userId, 0, maxDepth);
    return tree;
  }

  /**
   * Helper method to build hierarchical tree
   */
  private async buildTree(userId: string, currentDepth: number, maxDepth: number): Promise<any> {
    if (currentDepth >= maxDepth) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        points: true,
        hierarchyLevel: true,
        totalActivities: true,
      },
    });

    const children = await this.prisma.user.findMany({
      where: { recruitedBy: userId },
      select: { id: true },
    });

    const childTrees = await Promise.all(
      children.map((child) => this.buildTree(child.id, currentDepth + 1, maxDepth))
    );

    return {
      ...user,
      children: childTrees.filter((c) => c !== null),
      recruitsCount: children.length,
    };
  }

  /**
   * Update closure table when adding a recruit
   */
  private async updateClosureTable(recruiterId: string, recruitedId: string) {
    // Get all ancestors of the recruiter
    const recruiterAncestors = await this.prisma.userHierarchyClosure.findMany({
      where: { descendantId: recruiterId },
    });

    // Create closure entries for the new recruit
    const closureEntries = [
      // Self-referencing entry
      {
        ancestorId: recruitedId,
        descendantId: recruitedId,
        depth: 0,
      },
      // Direct parent entry
      {
        ancestorId: recruiterId,
        descendantId: recruitedId,
        depth: 1,
      },
      // All ancestor entries
      ...recruiterAncestors.map((ancestor) => ({
        ancestorId: ancestor.ancestorId,
        descendantId: recruitedId,
        depth: ancestor.depth + 1,
      })),
    ];

    await this.prisma.userHierarchyClosure.createMany({
      data: closureEntries,
      skipDuplicates: true,
    });
  }
}
