import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { SchemaManagerService } from './schema-manager.service';
import { CreateCampaignDto, UpdateCampaignDto } from './dto';
import { Campaign, CampaignStatus } from '@prisma/client';

@Injectable()
export class CampaignsService {
  constructor(
    private prisma: PrismaService,
    private schemaManager: SchemaManagerService,
  ) {}

  /**
   * Create a new campaign with its own schema
   */
  async create(createCampaignDto: CreateCampaignDto): Promise<Campaign> {
    const { organizationId, ...campaignData } = createCampaignDto;

    // Verify organization exists
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization || !organization.isActive) {
      throw new NotFoundException('Organization not found or inactive');
    }

    // Create campaign record
    const campaign = await this.prisma.campaign.create({
      data: {
        ...campaignData,
        organizationId,
        schemaName: '', // Will be updated after schema creation
        status: campaignData.status || CampaignStatus.DRAFT,
      },
    });

    // Generate schema name and update campaign
    const schemaName = `campaign_${campaign.id}`;

    try {
      // Create dedicated schema for this campaign
      await this.schemaManager.createCampaignSchema(campaign.id);

      // Update campaign with schema name
      const updatedCampaign = await this.prisma.campaign.update({
        where: { id: campaign.id },
        data: { schemaName },
        include: { organization: true },
      });

      return updatedCampaign;
    } catch (error) {
      // Rollback: delete campaign if schema creation fails
      await this.prisma.campaign.delete({ where: { id: campaign.id } });
      throw new ConflictException('Failed to create campaign schema');
    }
  }

  /**
   * Find all campaigns (optionally filtered by organization)
   */
  async findAll(organizationId?: string): Promise<Campaign[]> {
    return this.prisma.campaign.findMany({
      where: organizationId ? { organizationId } : undefined,
      include: { organization: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find a campaign by ID
   */
  async findOne(id: string): Promise<Campaign> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id },
      include: { organization: true },
    });

    if (!campaign) {
      throw new NotFoundException(`Campaign with ID ${id} not found`);
    }

    return campaign;
  }

  /**
   * Update a campaign
   */
  async update(id: string, updateCampaignDto: UpdateCampaignDto): Promise<Campaign> {
    await this.findOne(id); // Ensure exists

    return this.prisma.campaign.update({
      where: { id },
      data: updateCampaignDto,
      include: { organization: true },
    });
  }

  /**
   * Delete a campaign (archives it)
   */
  async remove(id: string): Promise<Campaign> {
    const campaign = await this.findOne(id);

    // Soft delete: set status to ARCHIVED
    return this.prisma.campaign.update({
      where: { id },
      data: { status: CampaignStatus.ARCHIVED },
    });
  }

  /**
   * Hard delete a campaign (deletes schema - use with caution!)
   */
  async hardDelete(id: string): Promise<void> {
    const campaign = await this.findOne(id);

    // Delete campaign schema
    await this.schemaManager.deleteCampaignSchema(id);

    // Delete campaign record
    await this.prisma.campaign.delete({ where: { id } });
  }

  /**
   * Get campaign statistics
   */
  async getStats(campaignId: string) {
    const campaign = await this.findOne(campaignId);

    // Query stats from campaign schema
    const stats = await this.prisma.withSchema(campaign.schemaName, async () => {
      const [totalUsers, activeUsers, totalActivities] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({
          where: {
            status: 'ACTIVE',
            lastActiveAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        }),
        this.prisma.activity.count(),
      ]);

      return {
        totalUsers,
        activeUsers,
        totalActivities,
      };
    });

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
      },
      stats,
    };
  }
}
