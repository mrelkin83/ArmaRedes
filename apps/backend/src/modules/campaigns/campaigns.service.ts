import { randomUUID } from 'crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { SchemaManagerService } from './schema-manager.service';
import { CreateCampaignDto, UpdateCampaignDto } from './dto';
import { Campaign, CampaignStatus } from '@prisma/client';

@Injectable()
export class CampaignsService {
  constructor(
    private prisma: PrismaService,
    private schemaManager: SchemaManagerService,
    private tenantSchema: TenantSchemaService,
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

    // Los datos de tenant viven en el schema al que apunta la conexión de
    // Prisma (ver TenantSchemaService). Antes se creaba un schema
    // `campaign_<id>` vacío -sin tablas- y todas las consultas SQL crudas
    // contra él fallaban con 42P01.
    const schemaName = await this.tenantSchema.getDefaultSchema();

    // `schemaName` es @unique: la primera campaña lo reclama y el resto queda
    // con una marca propia que el resolver traduce al schema real.
    const existing = await this.prisma.campaign.findUnique({
      where: { schemaName },
      select: { id: true },
    });

    return this.prisma.campaign.create({
      data: {
        ...campaignData,
        organizationId,
        schemaName: existing
          ? `tenant_${randomUUID().replace(/-/g, '')}`
          : schemaName,
        status: campaignData.status || CampaignStatus.DRAFT,
      },
      include: { organization: true },
    });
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
