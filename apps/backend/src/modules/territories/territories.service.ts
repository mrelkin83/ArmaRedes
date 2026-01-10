import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateTerritoryDto, UpdateTerritoryDto } from './dto';
import { Territory, TerritoryType } from '@prisma/client';

@Injectable()
export class TerritoriesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new territory
   */
  async create(campaignId: string, createTerritoryDto: CreateTerritoryDto): Promise<Territory> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Check if territory code already exists
      const existingTerritory = await this.prisma.territory.findUnique({
        where: { code: createTerritoryDto.code },
      });

      if (existingTerritory) {
        throw new ConflictException('Territory with this code already exists');
      }

      // If has parent, validate it exists
      if (createTerritoryDto.parentId) {
        const parent = await this.prisma.territory.findUnique({
          where: { id: createTerritoryDto.parentId },
        });

        if (!parent) {
          throw new NotFoundException('Parent territory not found');
        }

        // Validate hierarchy: DEPARTAMENTO -> MUNICIPIO -> COMUNA -> BARRIO
        this.validateTerritoryHierarchy(createTerritoryDto.type, parent.type);
      }

      return this.prisma.territory.create({
        data: createTerritoryDto,
      });
    });
  }

  /**
   * Find all territories with optional filters
   */
  async findAll(
    campaignId: string,
    filters?: {
      type?: TerritoryType;
      parentId?: string;
      search?: string;
    },
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const where: any = {};

      if (filters?.type) {
        where.type = filters.type;
      }

      if (filters?.parentId) {
        where.parentId = filters.parentId;
      }

      if (filters?.search) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { code: { contains: filters.search } },
        ];
      }

      return this.prisma.territory.findMany({
        where,
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          _count: {
            select: {
              children: true,
              users: true,
            },
          },
        },
        orderBy: [
          { type: 'asc' },
          { name: 'asc' },
        ],
      });
    });
  }

  /**
   * Find one territory by ID
   */
  async findOne(campaignId: string, territoryId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const territory = await this.prisma.territory.findUnique({
        where: { id: territoryId },
        include: {
          parent: true,
          children: {
            select: {
              id: true,
              name: true,
              type: true,
              code: true,
            },
          },
          users: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  role: true,
                  status: true,
                },
              },
            },
          },
        },
      });

      if (!territory) {
        throw new NotFoundException('Territory not found');
      }

      return territory;
    });
  }

  /**
   * Update a territory
   */
  async update(
    campaignId: string,
    territoryId: string,
    updateTerritoryDto: UpdateTerritoryDto,
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const territory = await this.prisma.territory.findUnique({
        where: { id: territoryId },
      });

      if (!territory) {
        throw new NotFoundException('Territory not found');
      }

      // If updating code, check uniqueness
      if (updateTerritoryDto.code && updateTerritoryDto.code !== territory.code) {
        const existingTerritory = await this.prisma.territory.findUnique({
          where: { code: updateTerritoryDto.code },
        });

        if (existingTerritory) {
          throw new ConflictException('Territory with this code already exists');
        }
      }

      // If updating parent, validate hierarchy
      if (updateTerritoryDto.parentId && updateTerritoryDto.parentId !== territory.parentId) {
        const parent = await this.prisma.territory.findUnique({
          where: { id: updateTerritoryDto.parentId },
        });

        if (!parent) {
          throw new NotFoundException('Parent territory not found');
        }

        const newType = updateTerritoryDto.type || territory.type;
        this.validateTerritoryHierarchy(newType, parent.type);
      }

      return this.prisma.territory.update({
        where: { id: territoryId },
        data: updateTerritoryDto,
      });
    });
  }

  /**
   * Delete a territory (only if no children and no assigned users)
   */
  async remove(campaignId: string, territoryId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const territory = await this.prisma.territory.findUnique({
        where: { id: territoryId },
        include: {
          _count: {
            select: {
              children: true,
              users: true,
            },
          },
        },
      });

      if (!territory) {
        throw new NotFoundException('Territory not found');
      }

      if (territory._count.children > 0) {
        throw new BadRequestException('Cannot delete territory with child territories');
      }

      if (territory._count.users > 0) {
        throw new BadRequestException('Cannot delete territory with assigned users');
      }

      return this.prisma.territory.delete({
        where: { id: territoryId },
      });
    });
  }

  /**
   * Get territory hierarchy tree
   */
  async getHierarchyTree(campaignId: string, rootTerritoryId?: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      if (rootTerritoryId) {
        // Get tree from specific root
        return this.buildTerritoryTree(rootTerritoryId);
      }

      // Get all top-level territories (DEPARTAMENTO)
      const rootTerritories = await this.prisma.territory.findMany({
        where: {
          type: TerritoryType.DEPARTAMENTO,
          parentId: null,
        },
        orderBy: { name: 'asc' },
      });

      return Promise.all(
        rootTerritories.map((root) => this.buildTerritoryTree(root.id)),
      );
    });
  }

  /**
   * Get statistics for a territory
   */
  async getTerritoryStats(campaignId: string, territoryId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const territory = await this.prisma.territory.findUnique({
        where: { id: territoryId },
        include: {
          _count: {
            select: {
              children: true,
              users: true,
            },
          },
        },
      });

      if (!territory) {
        throw new NotFoundException('Territory not found');
      }

      // Get all users in this territory and descendants
      const descendantTerritories = await this.getAllDescendants(territoryId);
      const allTerritoryIds = [territoryId, ...descendantTerritories.map((t) => t.id)];

      const [totalUsers, activeUsers, totalActivities] = await Promise.all([
        this.prisma.userTerritory.count({
          where: {
            territoryId: { in: allTerritoryIds },
          },
        }),
        this.prisma.userTerritory.count({
          where: {
            territoryId: { in: allTerritoryIds },
            user: {
              status: 'ACTIVE',
            },
          },
        }),
        this.prisma.activity.count({
          where: {
            user: {
              territories: {
                some: {
                  territoryId: { in: allTerritoryIds },
                },
              },
            },
          },
        }),
      ]);

      return {
        territory: {
          id: territory.id,
          name: territory.name,
          type: territory.type,
          code: territory.code,
        },
        stats: {
          directChildren: territory._count.children,
          totalDescendants: descendantTerritories.length,
          directUsers: territory._count.users,
          totalUsers,
          activeUsers,
          totalActivities,
        },
      };
    });
  }

  /**
   * Helper: Build territory tree recursively
   */
  private async buildTerritoryTree(territoryId: string): Promise<any> {
    const territory = await this.prisma.territory.findUnique({
      where: { id: territoryId },
      include: {
        children: {
          orderBy: { name: 'asc' },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    if (!territory) {
      return null;
    }

    const childrenTrees = await Promise.all(
      territory.children.map((child) => this.buildTerritoryTree(child.id)),
    );

    return {
      id: territory.id,
      name: territory.name,
      type: territory.type,
      code: territory.code,
      polygon: territory.polygon,
      userCount: territory._count.users,
      children: childrenTrees.filter((tree) => tree !== null),
    };
  }

  /**
   * Helper: Get all descendant territories
   */
  private async getAllDescendants(territoryId: string): Promise<Territory[]> {
    const children = await this.prisma.territory.findMany({
      where: { parentId: territoryId },
    });

    if (children.length === 0) {
      return [];
    }

    const descendants = await Promise.all(
      children.map((child) => this.getAllDescendants(child.id)),
    );

    return [...children, ...descendants.flat()];
  }

  /**
   * Helper: Validate territory hierarchy rules
   */
  private validateTerritoryHierarchy(childType: TerritoryType, parentType: TerritoryType) {
    const validHierarchy = {
      [TerritoryType.DEPARTAMENTO]: [],
      [TerritoryType.MUNICIPIO]: [TerritoryType.DEPARTAMENTO],
      [TerritoryType.COMUNA]: [TerritoryType.MUNICIPIO],
      [TerritoryType.BARRIO]: [TerritoryType.COMUNA],
    };

    const allowedParents = validHierarchy[childType];

    if (!allowedParents.includes(parentType)) {
      throw new BadRequestException(
        `Invalid hierarchy: ${childType} cannot be child of ${parentType}`,
      );
    }
  }
}
