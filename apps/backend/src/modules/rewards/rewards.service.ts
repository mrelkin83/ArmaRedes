import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateRewardDto, UpdateRewardDto, UpdateClaimDto } from './dto';
import { ClaimStatus } from '@prisma/client';
import { PointsService } from '../gamification/services/points.service';

@Injectable()
export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);

  constructor(
    private prisma: PrismaService,
    private pointsService: PointsService,
  ) {}

  /**
   * Create a new reward
   */
  async create(campaignId: string, createRewardDto: CreateRewardDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const pointsCost = createRewardDto.pointsCost ?? null;
    const inventory = createRewardDto.inventory ?? null;
    const image = createRewardDto.image ?? null;
    const isActive = createRewardDto.isActive ?? true;

    const reward = await this.prisma.$queryRawUnsafe<any[]>(
      `INSERT INTO "${campaign.schemaName}"."rewards" (
        "id", "name", "description", "type", "pointsCost", "inventory", "image", "isActive", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        '${createRewardDto.name}',
        '${createRewardDto.description}',
        '${createRewardDto.type}',
        ${pointsCost},
        ${inventory},
        ${image ? `'${image}'` : 'NULL'},
        ${isActive},
        NOW(),
        NOW()
      )
      RETURNING *`
    );

    return reward[0];
  }

  /**
   * Find all rewards
   */
  async findAll(campaignId: string, includeInactive: boolean = false) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const whereClause = includeInactive ? '' : 'WHERE "isActive" = true';

    const rewards = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "${campaign.schemaName}"."rewards" ${whereClause} ORDER BY "createdAt" DESC`
    );

    return rewards;
  }

  /**
   * Find available rewards for a user (sufficient points + inventory available)
   */
  async findAvailable(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Get user points
    const users = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT "points" FROM "${campaign.schemaName}"."users" WHERE "id" = '${userId}' LIMIT 1`
    );

    const user = users[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userPoints = user.points;

    // Get available rewards
    const rewards = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "${campaign.schemaName}"."rewards"
       WHERE "isActive" = true
       AND ("pointsCost" IS NULL OR "pointsCost" <= ${userPoints})
       AND ("inventory" IS NULL OR "inventory" > 0)
       ORDER BY "pointsCost" ASC NULLS FIRST`
    );

    return rewards;
  }

  /**
   * Find one reward by ID
   */
  async findOne(campaignId: string, rewardId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const rewards = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "${campaign.schemaName}"."rewards" WHERE "id" = '${rewardId}' LIMIT 1`
    );

    const reward = rewards[0];
    if (!reward) {
      throw new NotFoundException('Reward not found');
    }

    return reward;
  }

  /**
   * Update a reward
   */
  async update(campaignId: string, rewardId: string, updateRewardDto: UpdateRewardDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Build update fields
    const updates: string[] = [];
    if (updateRewardDto.name !== undefined) updates.push(`"name" = '${updateRewardDto.name}'`);
    if (updateRewardDto.description !== undefined) updates.push(`"description" = '${updateRewardDto.description}'`);
    if (updateRewardDto.type !== undefined) updates.push(`"type" = '${updateRewardDto.type}'`);
    if (updateRewardDto.pointsCost !== undefined) updates.push(`"pointsCost" = ${updateRewardDto.pointsCost}`);
    if (updateRewardDto.inventory !== undefined) updates.push(`"inventory" = ${updateRewardDto.inventory}`);
    if (updateRewardDto.image !== undefined) updates.push(`"image" = '${updateRewardDto.image}'`);
    if (updateRewardDto.isActive !== undefined) updates.push(`"isActive" = ${updateRewardDto.isActive}`);
    updates.push(`"updatedAt" = NOW()`);

    if (updates.length === 1) {
      return this.findOne(campaignId, rewardId);
    }

    const rewards = await this.prisma.$queryRawUnsafe<any[]>(
      `UPDATE "${campaign.schemaName}"."rewards"
       SET ${updates.join(', ')}
       WHERE "id" = '${rewardId}'
       RETURNING *`
    );

    const reward = rewards[0];
    if (!reward) {
      throw new NotFoundException('Reward not found');
    }

    return reward;
  }

  /**
   * Soft delete a reward (mark as inactive)
   */
  async remove(campaignId: string, rewardId: string) {
    return this.update(campaignId, rewardId, { isActive: false });
  }

  /**
   * Claim a reward
   */
  async claimReward(campaignId: string, userId: string, rewardId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Get reward
    const reward = await this.findOne(campaignId, rewardId);

    if (!reward.isActive) {
      throw new BadRequestException('Reward is not available');
    }

    // Check inventory
    if (reward.inventory !== null && reward.inventory <= 0) {
      throw new BadRequestException('Reward is out of stock');
    }

    // Get user points
    const users = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT "points", "fullName" FROM "${campaign.schemaName}"."users" WHERE "id" = '${userId}' LIMIT 1`
    );

    const user = users[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user has enough points
    if (reward.pointsCost !== null && user.points < reward.pointsCost) {
      throw new BadRequestException('Insufficient points');
    }

    // Deduct points if reward has cost
    if (reward.pointsCost !== null && reward.pointsCost > 0) {
      await this.pointsService.deductPoints(
        userId,
        reward.pointsCost,
        'REWARD_CLAIM',
        `Canje de premio: ${reward.name}`,
      );
    }

    // Decrease inventory if applicable
    if (reward.inventory !== null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE "${campaign.schemaName}"."rewards"
         SET "inventory" = "inventory" - 1, "updatedAt" = NOW()
         WHERE "id" = '${rewardId}'`
      );
    }

    // Create claim record
    const claims = await this.prisma.$queryRawUnsafe<any[]>(
      `INSERT INTO "${campaign.schemaName}"."reward_claims" (
        "id", "userId", "rewardId", "status", "claimedAt"
      ) VALUES (
        gen_random_uuid(), '${userId}', '${rewardId}', 'PENDING', NOW()
      )
      RETURNING *`
    );

    const claim = claims[0];

    this.logger.log(`User ${user.fullName} claimed reward ${reward.name}`);

    return {
      ...claim,
      reward,
    };
  }

  /**
   * Get user's claims
   */
  async getMyClaims(campaignId: string, userId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const claims = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        c.*,
        r."name" as "rewardName",
        r."description" as "rewardDescription",
        r."type" as "rewardType",
        r."image" as "rewardImage"
       FROM "${campaign.schemaName}"."reward_claims" c
       JOIN "${campaign.schemaName}"."rewards" r ON c."rewardId" = r."id"
       WHERE c."userId" = '${userId}'
       ORDER BY c."claimedAt" DESC`
    );

    return claims;
  }

  /**
   * Get all claims (admin)
   */
  async getAllClaims(campaignId: string, status?: ClaimStatus) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const whereClause = status ? `WHERE c."status" = '${status}'` : '';

    const claims = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        c.*,
        r."name" as "rewardName",
        r."description" as "rewardDescription",
        r."type" as "rewardType",
        u."fullName" as "userName",
        u."email" as "userEmail"
       FROM "${campaign.schemaName}"."reward_claims" c
       JOIN "${campaign.schemaName}"."rewards" r ON c."rewardId" = r."id"
       JOIN "${campaign.schemaName}"."users" u ON c."userId" = u."id"
       ${whereClause}
       ORDER BY c."claimedAt" DESC`
    );

    return claims;
  }

  /**
   * Update claim status (admin approval workflow)
   */
  async updateClaimStatus(
    campaignId: string,
    claimId: string,
    updateClaimDto: UpdateClaimDto,
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const deliveredAt = updateClaimDto.status === 'DELIVERED' ? ', "deliveredAt" = NOW()' : '';

    const claims = await this.prisma.$queryRawUnsafe<any[]>(
      `UPDATE "${campaign.schemaName}"."reward_claims"
       SET "status" = '${updateClaimDto.status}'${deliveredAt}
       WHERE "id" = '${claimId}'
       RETURNING *`
    );

    const claim = claims[0];
    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    // If rejected, refund points
    if (updateClaimDto.status === 'REJECTED') {
      const rewards = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "${campaign.schemaName}"."rewards" WHERE "id" = '${claim.rewardId}' LIMIT 1`
      );
      const reward = rewards[0];

      if (reward && reward.pointsCost !== null && reward.pointsCost > 0) {
        await this.pointsService.awardPoints(
          campaignId,
          claim.userId,
          reward.pointsCost,
          'REWARD_REFUND',
          `Reembolso de premio rechazado: ${reward.name}`,
        );

        // Restore inventory
        if (reward.inventory !== null) {
          await this.prisma.$executeRawUnsafe(
            `UPDATE "${campaign.schemaName}"."rewards"
             SET "inventory" = "inventory" + 1, "updatedAt" = NOW()
             WHERE "id" = '${reward.id}'`
          );
        }
      }
    }

    return claim;
  }
}
