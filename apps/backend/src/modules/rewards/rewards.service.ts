import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { CreateRewardDto, UpdateRewardDto, UpdateClaimDto } from './dto';
import { ClaimStatus } from '@prisma/client';
import { PointsService } from '../gamification/services/points.service';

@Injectable()
export class RewardsService {
  private readonly logger = new Logger(RewardsService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private pointsService: PointsService,
  ) {}

  /** Referencias de tabla ya validadas para el tenant indicado. */
  private async tables(campaignId: string) {
    const schema = await this.tenantSchema.getSchemaName(campaignId);

    return {
      rewards: Prisma.raw(`"${schema}"."rewards"`),
      claims: Prisma.raw(`"${schema}"."reward_claims"`),
      users: Prisma.raw(`"${schema}"."users"`),
      // Prisma envía los parámetros como text, así que los valores destinados
      // a columnas enum necesitan conversión explícita. El tipo vive en el
      // mismo schema que las tablas, por eso se cualifica.
      rewardType: Prisma.raw(`"${schema}"."RewardType"`),
      claimStatus: Prisma.raw(`"${schema}"."ClaimStatus"`),
    };
  }

  /**
   * Create a new reward
   */
  async create(campaignId: string, createRewardDto: CreateRewardDto) {
    const { rewards, rewardType } = await this.tables(campaignId);

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      INSERT INTO ${rewards} (
        "id", "name", "description", "type", "pointsCost", "inventory",
        "image", "isActive", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${createRewardDto.name},
        ${createRewardDto.description},
        ${createRewardDto.type}::${rewardType},
        ${createRewardDto.pointsCost ?? null},
        ${createRewardDto.inventory ?? null},
        ${createRewardDto.image ?? null},
        ${createRewardDto.isActive ?? true},
        NOW(),
        NOW()
      )
      RETURNING *
    `);

    return rows[0];
  }

  /**
   * Find all rewards
   */
  async findAll(campaignId: string, includeInactive: boolean = false) {
    const { rewards } = await this.tables(campaignId);

    return this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT * FROM ${rewards}
      WHERE ${includeInactive ? Prisma.sql`TRUE` : Prisma.sql`"isActive" = true`}
      ORDER BY "createdAt" DESC
    `);
  }

  /**
   * Find available rewards for a user (sufficient points + inventory available)
   */
  async findAvailable(campaignId: string, userId: string) {
    const { rewards, users } = await this.tables(campaignId);

    const userRows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT "points" FROM ${users} WHERE "id" = ${userId} LIMIT 1
    `);

    const user = userRows[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT * FROM ${rewards}
      WHERE "isActive" = true
        AND ("pointsCost" IS NULL OR "pointsCost" <= ${user.points})
        AND ("inventory" IS NULL OR "inventory" > 0)
      ORDER BY "pointsCost" ASC NULLS FIRST
    `);
  }

  /**
   * Find one reward by ID
   */
  async findOne(campaignId: string, rewardId: string) {
    const { rewards } = await this.tables(campaignId);

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT * FROM ${rewards} WHERE "id" = ${rewardId} LIMIT 1
    `);

    const reward = rows[0];
    if (!reward) {
      throw new NotFoundException('Reward not found');
    }

    return reward;
  }

  /**
   * Update a reward
   */
  async update(
    campaignId: string,
    rewardId: string,
    updateRewardDto: UpdateRewardDto,
  ) {
    const { rewards, rewardType } = await this.tables(campaignId);

    const updates: Prisma.Sql[] = [];

    if (updateRewardDto.name !== undefined) {
      updates.push(Prisma.sql`"name" = ${updateRewardDto.name}`);
    }
    if (updateRewardDto.description !== undefined) {
      updates.push(Prisma.sql`"description" = ${updateRewardDto.description}`);
    }
    if (updateRewardDto.type !== undefined) {
      updates.push(Prisma.sql`"type" = ${updateRewardDto.type}::${rewardType}`);
    }
    if (updateRewardDto.pointsCost !== undefined) {
      updates.push(Prisma.sql`"pointsCost" = ${updateRewardDto.pointsCost}`);
    }
    if (updateRewardDto.inventory !== undefined) {
      updates.push(Prisma.sql`"inventory" = ${updateRewardDto.inventory}`);
    }
    if (updateRewardDto.image !== undefined) {
      updates.push(Prisma.sql`"image" = ${updateRewardDto.image ?? null}`);
    }
    if (updateRewardDto.isActive !== undefined) {
      updates.push(Prisma.sql`"isActive" = ${updateRewardDto.isActive}`);
    }

    if (updates.length === 0) {
      return this.findOne(campaignId, rewardId);
    }

    updates.push(Prisma.sql`"updatedAt" = NOW()`);

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      UPDATE ${rewards}
      SET ${Prisma.join(updates, ', ')}
      WHERE "id" = ${rewardId}
      RETURNING *
    `);

    const reward = rows[0];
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
   * Claim a reward.
   *
   * El descuento de inventario es condicional y atómico: si dos usuarios
   * canjean la última unidad a la vez, sólo uno consigue actualizar la fila.
   */
  async claimReward(campaignId: string, userId: string, rewardId: string) {
    const { rewards, claims, users, claimStatus } = await this.tables(campaignId);

    const reward = await this.findOne(campaignId, rewardId);

    if (!reward.isActive) {
      throw new BadRequestException('Reward is not available');
    }

    if (reward.inventory !== null && reward.inventory <= 0) {
      throw new BadRequestException('Reward is out of stock');
    }

    const userRows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT "points", "fullName" FROM ${users} WHERE "id" = ${userId} LIMIT 1
    `);

    const user = userRows[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (reward.pointsCost !== null && user.points < reward.pointsCost) {
      throw new BadRequestException('Insufficient points');
    }

    // Reserva de inventario antes de tocar los puntos: si falla, el usuario no
    // pierde nada.
    if (reward.inventory !== null) {
      const reserved = await this.prisma.$executeRaw(Prisma.sql`
        UPDATE ${rewards}
        SET "inventory" = "inventory" - 1, "updatedAt" = NOW()
        WHERE "id" = ${rewardId} AND "inventory" > 0
      `);

      if (reserved === 0) {
        throw new BadRequestException('Reward is out of stock');
      }
    }

    try {
      if (reward.pointsCost !== null && reward.pointsCost > 0) {
        await this.pointsService.deductPoints(
          userId,
          reward.pointsCost,
          'REWARD_CLAIM',
          `Canje de premio: ${reward.name}`,
        );
      }

      const claimRows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
        INSERT INTO ${claims} ("id", "userId", "rewardId", "status", "claimedAt")
        VALUES (gen_random_uuid()::text, ${userId}, ${rewardId}, 'PENDING'::${claimStatus}, NOW())
        RETURNING *
      `);

      this.logger.log(`User ${user.fullName} claimed reward ${reward.name}`);

      return { ...claimRows[0], reward };
    } catch (error) {
      // Compensación: devolver la unidad reservada.
      if (reward.inventory !== null) {
        await this.prisma
          .$executeRaw(Prisma.sql`
            UPDATE ${rewards}
            SET "inventory" = "inventory" + 1, "updatedAt" = NOW()
            WHERE "id" = ${rewardId}
          `)
          .catch((rollbackError) =>
            this.logger.error(
              `No se pudo devolver el inventario de ${rewardId}`,
              rollbackError,
            ),
          );
      }

      throw error;
    }
  }

  /**
   * Get user's claims
   */
  async getMyClaims(campaignId: string, userId: string) {
    const { claims, rewards, claimStatus } = await this.tables(campaignId);

    return this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        c.*,
        r."name" as "rewardName",
        r."description" as "rewardDescription",
        r."type" as "rewardType",
        r."image" as "rewardImage"
      FROM ${claims} c
      JOIN ${rewards} r ON c."rewardId" = r."id"
      WHERE c."userId" = ${userId}
      ORDER BY c."claimedAt" DESC
    `);
  }

  /**
   * Get all claims (admin)
   */
  async getAllClaims(campaignId: string, status?: ClaimStatus) {
    const { claims, rewards, users, claimStatus } = await this.tables(campaignId);

    return this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        c.*,
        r."name" as "rewardName",
        r."description" as "rewardDescription",
        r."type" as "rewardType",
        u."fullName" as "userName",
        u."email" as "userEmail"
      FROM ${claims} c
      JOIN ${rewards} r ON c."rewardId" = r."id"
      JOIN ${users} u ON c."userId" = u."id"
      WHERE ${
        status
          ? Prisma.sql`c."status" = ${status}::${claimStatus}`
          : Prisma.sql`TRUE`
      }
      ORDER BY c."claimedAt" DESC
    `);
  }

  /**
   * Resumen de premios y canjes que consume la página de premios.
   */
  async getStats(campaignId: string) {
    const { rewards, claims } = await this.tables(campaignId);

    const [rewardRows, claimRows] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT COUNT(*) FILTER (WHERE "isActive" = true) AS "totalRewards"
        FROM ${rewards}
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          COUNT(*) AS "totalClaims",
          COUNT(*) FILTER (WHERE c."status" = 'PENDING') AS "pendingClaims",
          COALESCE(SUM(r."pointsCost"), 0) AS "totalPointsClaimed"
        FROM ${claims} c
        JOIN ${rewards} r ON r."id" = c."rewardId"
      `),
    ]);

    const toNumber = (value: unknown) => {
      const parsed = Number(value ?? 0);
      return Number.isFinite(parsed) ? parsed : 0;
    };

    return {
      totalRewards: toNumber(rewardRows[0]?.totalRewards),
      totalClaims: toNumber(claimRows[0]?.totalClaims),
      pendingClaims: toNumber(claimRows[0]?.pendingClaims),
      totalPointsClaimed: toNumber(claimRows[0]?.totalPointsClaimed),
    };
  }

  /**
   * Update claim status (admin approval workflow)
   */
  async updateClaimStatus(
    campaignId: string,
    claimId: string,
    updateClaimDto: UpdateClaimDto,
  ) {
    const { claims, rewards, claimStatus } = await this.tables(campaignId);

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      UPDATE ${claims}
      SET "status" = ${updateClaimDto.status}::${claimStatus}
        ${
          updateClaimDto.status === ClaimStatus.DELIVERED
            ? Prisma.sql`, "deliveredAt" = NOW()`
            : Prisma.empty
        }
      WHERE "id" = ${claimId}
      RETURNING *
    `);

    const claim = rows[0];
    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    // Al rechazar se devuelven puntos e inventario.
    if (updateClaimDto.status === ClaimStatus.REJECTED) {
      const rewardRows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT * FROM ${rewards} WHERE "id" = ${claim.rewardId} LIMIT 1
      `);

      const reward = rewardRows[0];

      if (reward && reward.pointsCost !== null && reward.pointsCost > 0) {
        await this.pointsService.awardPoints(
          claim.userId,
          reward.pointsCost,
          'REWARD_REFUND',
          `Reembolso de premio rechazado: ${reward.name}`,
        );
      }

      if (reward && reward.inventory !== null) {
        await this.prisma.$executeRaw(Prisma.sql`
          UPDATE ${rewards}
          SET "inventory" = "inventory" + 1, "updatedAt" = NOW()
          WHERE "id" = ${reward.id}
        `);
      }
    }

    return claim;
  }
}
