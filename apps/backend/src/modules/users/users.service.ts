import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '@/database/prisma/prisma.service';
import { HierarchyService } from './hierarchy.service';
import { CreateUserDto, UpdateUserDto, AssignTerritoryDto } from './dto';
import { User, UserStatus } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private hierarchyService: HierarchyService
  ) {}

  /**
   * Create a new user in a campaign
   */
  async create(
    campaignId: string,
    createUserDto: CreateUserDto,
    _createdBy?: string
  ): Promise<User> {
    const { email, phone, password, documentNumber, recruitedBy, ...userData } = createUserDto;

    // Get campaign schema
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Check if user already exists
      const existingUser = await this.prisma.user.findFirst({
        where: {
          OR: [{ email }, { phone }, { documentNumber }],
        },
      });

      if (existingUser) {
        throw new ConflictException('User with this email, phone or document already exists');
      }

      // If has recruiter, validate hierarchy
      if (recruitedBy) {
        const recruiter = await this.prisma.user.findUnique({
          where: { id: recruitedBy },
        });

        if (!recruiter || recruiter.status !== UserStatus.ACTIVE) {
          throw new NotFoundException('Recruiter not found or inactive');
        }
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await this.prisma.user.create({
        data: {
          email,
          phone,
          password: hashedPassword,
          documentNumber,
          ...userData,
          recruitedBy,
          hierarchyLevel: 0, // Will be updated after closure creation
        },
      });

      // Create hierarchy closures
      if (recruitedBy) {
        await this.hierarchyService.createHierarchyClosures(
          campaign.schemaName,
          user.id,
          recruitedBy
        );

        // Update hierarchy level
        const level = await this.hierarchyService.calculateHierarchyLevel(
          campaign.schemaName,
          user.id
        );

        await this.prisma.user.update({
          where: { id: user.id },
          data: { hierarchyLevel: level },
        });
      } else {
        // Self-reference for root users
        await this.prisma.userHierarchyClosure.create({
          data: {
            ancestorId: user.id,
            descendantId: user.id,
            depth: 0,
          },
        });
      }

      return user;
    });
  }

  /**
   * Find all users in a campaign (with filters)
   */
  async findAll(
    campaignId: string,
    filters?: {
      role?: string;
      status?: UserStatus;
      recruitedBy?: string;
      territoryId?: string;
      search?: string;
    }
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const where: any = {};

      if (filters?.role) {
        where.role = filters.role;
      }

      if (filters?.status) {
        where.status = filters.status;
      }

      if (filters?.recruitedBy) {
        where.recruitedBy = filters.recruitedBy;
      }

      if (filters?.search) {
        where.OR = [
          { fullName: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
          { phone: { contains: filters.search } },
          { documentNumber: { contains: filters.search } },
        ];
      }

      // Territory filter requires join
      if (filters?.territoryId) {
        where.territories = {
          some: {
            territoryId: filters.territoryId,
          },
        };
      }

      return this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          documentType: true,
          documentNumber: true,
          role: true,
          recruitedBy: true,
          hierarchyLevel: true,
          points: true,
          currentRank: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          lastActiveAt: true,
          territories: {
            include: {
              territory: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  }

  /**
   * Find one user by ID
   */
  async findOne(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          territories: {
            include: {
              territory: true,
            },
          },
          recruiter: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Remove password from response
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }

  /**
   * Update user
   */
  async update(
    campaignId: string,
    userId: string,
    updateUserDto: UpdateUserDto,
    updatedBy?: string
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Verify user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // 🔴 CONTRATO TÉCNICO: INMUTABILIDAD GENEALÓGICA
      // La genealogía es INMUTABLE. recruitedBy NO puede modificarse.
      if ('recruitedBy' in updateUserDto && updateUserDto.recruitedBy !== undefined) {
        if (user.recruitedBy !== null && updateUserDto.recruitedBy !== user.recruitedBy) {
          throw new ForbiddenException(
            'VIOLACIÓN DEL CONTRATO TÉCNICO: La genealogía es inmutable. ' +
              'El campo recruitedBy (parentId) NO puede modificarse una vez establecido. ' +
              'La estructura arborescente debe permanecer rígida e inmutable.'
          );
        }
      }

      // If updatedBy is provided, validate hierarchy
      if (updatedBy && updatedBy !== userId) {
        await this.hierarchyService.validateCanManage(campaign.schemaName, updatedBy, userId);
      }

      // Update user
      const updated = await this.prisma.user.update({
        where: { id: userId },
        data: updateUserDto,
      });

      const { password, ...userWithoutPassword } = updated;
      return userWithoutPassword;
    });
  }

  /**
   * Soft delete user (set status to DELETED)
   */
  async remove(campaignId: string, userId: string, deletedBy?: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Verify user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // If deletedBy is provided, validate hierarchy
      if (deletedBy && deletedBy !== userId) {
        await this.hierarchyService.validateCanManage(campaign.schemaName, deletedBy, userId);
      }

      return this.prisma.user.update({
        where: { id: userId },
        data: { status: UserStatus.DELETED },
      });
    });
  }

  /**
   * Assign territories to user
   */
  async assignTerritories(campaignId: string, assignTerritoryDto: AssignTerritoryDto) {
    const { userId, territoryIds } = assignTerritoryDto;

    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Verify user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Remove existing territories
      await this.prisma.userTerritory.deleteMany({
        where: { userId },
      });

      // Assign new territories
      await this.prisma.userTerritory.createMany({
        data: territoryIds.map((territoryId) => ({
          userId,
          territoryId,
          assignedBy: userId, // TODO: get from current user context
          assignedAt: new Date(),
        })),
      });

      return this.findOne(campaignId, userId);
    });
  }

  /**
   * Get user's subordinates (network)
   */
  async getSubordinates(campaignId: string, userId: string, maxDepth?: number) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.hierarchyService.getSubordinates(campaign.schemaName, userId, maxDepth);
  }

  /**
   * Get user's hierarchy tree
   */
  async getHierarchyTree(campaignId: string, userId: string, maxDepth: number = 5) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.hierarchyService.getHierarchyTree(campaign.schemaName, userId, maxDepth);
  }

  /**
   * Get user statistics
   */
  async getUserStats(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const [user, totalRecruits, directRecruits, totalActivities] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            fullName: true,
            role: true,
            points: true,
            currentRank: true,
            hierarchyLevel: true,
          },
        }),
        this.prisma.userHierarchyClosure.count({
          where: {
            ancestorId: userId,
            depth: { gt: 0 },
          },
        }),
        this.prisma.user.count({
          where: { recruitedBy: userId },
        }),
        this.prisma.activity.count({
          where: { userId },
        }),
      ]);

      return {
        user,
        stats: {
          totalRecruits,
          directRecruits,
          totalActivities,
        },
      };
    });
  }
}
