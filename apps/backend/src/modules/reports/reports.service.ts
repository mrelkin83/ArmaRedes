import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { ReportFiltersDto, ReportType } from './dto';

/**
 * Generación de reportes de campaña.
 *
 * Notas de la revisión:
 *  - Los filtros venían concatenados en el SQL (inyección). Ahora todo va
 *    parametrizado con `Prisma.sql`.
 *  - Las agregaciones de PostgreSQL (`COUNT`, `SUM`) llegan como `BigInt` y
 *    se devolvían tal cual, lo que rompía la serialización JSON de Nest
 *    ("Do not know how to serialize a BigInt") con un 500.
 *  - La relación de rango en `users` es `currentRankId`, no `rankId`.
 */
@Injectable()
export class ReportsService {
  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
  ) {}

  private async tables(campaignId: string) {
    const schema = await this.tenantSchema.getSchemaName(campaignId);

    return {
      users: Prisma.raw(`"${schema}"."users"`),
      activities: Prisma.raw(`"${schema}"."activities"`),
      activityTypes: Prisma.raw(`"${schema}"."activity_types"`),
      territories: Prisma.raw(`"${schema}"."territories"`),
      userTerritories: Prisma.raw(`"${schema}"."user_territories"`),
      ranks: Prisma.raw(`"${schema}"."ranks"`),
      badges: Prisma.raw(`"${schema}"."badges"`),
      userBadges: Prisma.raw(`"${schema}"."user_badges"`),
    };
  }

  private dateConditions(
    filters: ReportFiltersDto,
    column: Prisma.Sql,
  ): Prisma.Sql[] {
    const conditions: Prisma.Sql[] = [];

    if (filters.dateFrom) {
      conditions.push(Prisma.sql`${column} >= ${new Date(filters.dateFrom)}`);
    }

    if (filters.dateTo) {
      conditions.push(Prisma.sql`${column} <= ${new Date(filters.dateTo)}`);
    }

    return conditions;
  }

  private where(conditions: Prisma.Sql[]): Prisma.Sql {
    return conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
      : Prisma.empty;
  }

  /** Convierte BigInt/Decimal de PostgreSQL a number serializable. */
  private num(value: unknown): number {
    if (value === null || value === undefined) {
      return 0;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private async campaignHeader(campaignId: string) {
    const { campaign } = await this.tenantSchema.getCampaignWithSchema(campaignId);

    return { id: campaign.id, name: campaign.name };
  }

  /**
   * Generate activities report
   */
  async generateActivitiesReport(campaignId: string, filters: ReportFiltersDto) {
    const { activities, activityTypes, territories, users } =
      await this.tables(campaignId);

    const conditions = [
      ...this.dateConditions(filters, Prisma.sql`a."createdAt"`),
      ...(filters.territoryId
        ? [Prisma.sql`a."territoryId" = ${filters.territoryId}`]
        : []),
      ...(filters.userIds?.length
        ? [
            Prisma.sql`a."userId" IN (${Prisma.join(
              filters.userIds.map((id) => Prisma.sql`${id}`),
              ', ',
            )})`,
          ]
        : []),
    ];

    const whereClause = this.where(conditions);

    const [summaryRows, byType, topPerformers] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          COUNT(*) AS "totalActivities",
          COUNT(*) FILTER (WHERE a."status" = 'APPROVED') AS "approvedActivities",
          COUNT(*) FILTER (WHERE a."status" = 'PENDING') AS "pendingActivities",
          COUNT(*) FILTER (WHERE a."status" = 'REJECTED') AS "rejectedActivities",
          COALESCE(SUM(a."points") FILTER (WHERE a."status" = 'APPROVED'), 0) AS "totalPoints",
          COUNT(DISTINCT a."userId") AS "uniqueUsers"
        FROM ${activities} a
        ${whereClause}
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          atype."name" AS "typeName",
          atype."code" AS "typeCode",
          COUNT(*) AS "count",
          COUNT(*) FILTER (WHERE a."status" = 'APPROVED') AS "approved",
          COALESCE(SUM(a."points") FILTER (WHERE a."status" = 'APPROVED'), 0) AS "totalPoints"
        FROM ${activities} a
        JOIN ${activityTypes} atype ON a."activityTypeId" = atype."id"
        ${whereClause}
        GROUP BY atype."name", atype."code"
        ORDER BY "count" DESC
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          u."fullName" AS "fullName",
          u."email" AS "email",
          u."role" AS "role",
          COUNT(*) AS "activitiesCount",
          COUNT(*) FILTER (WHERE a."status" = 'APPROVED') AS "approvedCount",
          COALESCE(SUM(a."points") FILTER (WHERE a."status" = 'APPROVED'), 0) AS "totalPoints"
        FROM ${activities} a
        JOIN ${users} u ON a."userId" = u."id"
        ${whereClause}
        GROUP BY u."fullName", u."email", u."role"
        ORDER BY "totalPoints" DESC
        LIMIT 20
      `),
    ]);

    const byTerritory = filters.territoryId
      ? null
      : await this.prisma.$queryRaw<any[]>(Prisma.sql`
          SELECT
            t."name" AS "territoryName",
            t."type" AS "territoryType",
            COUNT(*) AS "count",
            COUNT(*) FILTER (WHERE a."status" = 'APPROVED') AS "approved",
            COALESCE(SUM(a."points") FILTER (WHERE a."status" = 'APPROVED'), 0) AS "totalPoints"
          FROM ${activities} a
          LEFT JOIN ${territories} t ON a."territoryId" = t."id"
          ${whereClause}
          GROUP BY t."name", t."type"
          ORDER BY "count" DESC
          LIMIT 20
        `);

    let detailedActivities: any[] | null = null;
    if (filters.includeDetails) {
      const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          a."id",
          a."title",
          a."description",
          a."status",
          a."points",
          a."createdAt",
          a."approvedAt",
          u."fullName" AS "userName",
          u."email" AS "userEmail",
          atype."name" AS "activityType",
          t."name" AS "territoryName"
        FROM ${activities} a
        JOIN ${users} u ON a."userId" = u."id"
        JOIN ${activityTypes} atype ON a."activityTypeId" = atype."id"
        LEFT JOIN ${territories} t ON a."territoryId" = t."id"
        ${whereClause}
        ORDER BY a."createdAt" DESC
        LIMIT 1000
      `);

      detailedActivities = rows.map((r) => ({
        ...r,
        points: this.num(r.points),
      }));
    }

    const summary = summaryRows[0] ?? {};

    return {
      campaign: await this.campaignHeader(campaignId),
      filters,
      generatedAt: new Date(),
      summary: {
        totalActivities: this.num(summary.totalActivities),
        approvedActivities: this.num(summary.approvedActivities),
        pendingActivities: this.num(summary.pendingActivities),
        rejectedActivities: this.num(summary.rejectedActivities),
        totalPoints: this.num(summary.totalPoints),
        uniqueUsers: this.num(summary.uniqueUsers),
      },
      byType: byType.map((r) => ({
        typeName: r.typeName,
        typeCode: r.typeCode,
        count: this.num(r.count),
        approved: this.num(r.approved),
        totalPoints: this.num(r.totalPoints),
      })),
      byTerritory:
        byTerritory?.map((r) => ({
          territoryName: r.territoryName,
          territoryType: r.territoryType,
          count: this.num(r.count),
          approved: this.num(r.approved),
          totalPoints: this.num(r.totalPoints),
        })) ?? null,
      topPerformers: topPerformers.map((r) => ({
        fullName: r.fullName,
        email: r.email,
        role: r.role,
        activitiesCount: this.num(r.activitiesCount),
        approvedCount: this.num(r.approvedCount),
        totalPoints: this.num(r.totalPoints),
      })),
      detailedActivities,
    };
  }

  /**
   * Generate users report
   */
  async generateUsersReport(campaignId: string, filters: ReportFiltersDto) {
    const { users, userTerritories, ranks } = await this.tables(campaignId);

    const conditions = [
      Prisma.sql`u."status" = 'ACTIVE'`,
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...(filters.territoryId
        ? [
            Prisma.sql`EXISTS (
              SELECT 1 FROM ${userTerritories} ut
              WHERE ut."userId" = u."id" AND ut."territoryId" = ${filters.territoryId}
            )`,
          ]
        : []),
      ...(filters.role ? [Prisma.sql`u."role" = ${filters.role}`] : []),
    ];

    const whereClause = this.where(conditions);

    const [summaryRows, byRole, byRank, topUsers] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          COUNT(*) AS "totalUsers",
          COALESCE(SUM(u."points"), 0) AS "totalPoints",
          COALESCE(SUM(u."totalActivities"), 0) AS "totalActivities",
          COALESCE(AVG(u."points"), 0) AS "avgPoints",
          COALESCE(AVG(u."totalActivities"), 0) AS "avgActivities"
        FROM ${users} u
        ${whereClause}
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          u."role" AS "role",
          COUNT(*) AS "count",
          COALESCE(SUM(u."points"), 0) AS "totalPoints",
          COALESCE(SUM(u."totalActivities"), 0) AS "totalActivities"
        FROM ${users} u
        ${whereClause}
        GROUP BY u."role"
        ORDER BY "count" DESC
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          r."name" AS "rankName",
          r."code" AS "rankCode",
          COUNT(*) AS "count"
        FROM ${users} u
        LEFT JOIN ${ranks} r ON u."currentRankId" = r."id"
        ${whereClause}
        GROUP BY r."name", r."code"
        ORDER BY "count" DESC
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          u."fullName" AS "fullName",
          u."email" AS "email",
          u."role" AS "role",
          u."points" AS "points",
          u."totalActivities" AS "totalActivities",
          u."currentStreak" AS "currentStreak",
          r."name" AS "rankName"
        FROM ${users} u
        LEFT JOIN ${ranks} r ON u."currentRankId" = r."id"
        ${whereClause}
        ORDER BY u."points" DESC
        LIMIT 50
      `),
    ]);

    const summary = summaryRows[0] ?? {};

    return {
      campaign: await this.campaignHeader(campaignId),
      filters,
      generatedAt: new Date(),
      summary: {
        totalUsers: this.num(summary.totalUsers),
        totalPoints: this.num(summary.totalPoints),
        totalActivities: this.num(summary.totalActivities),
        avgPoints: this.num(summary.avgPoints),
        avgActivities: this.num(summary.avgActivities),
      },
      byRole: byRole.map((r) => ({
        role: r.role,
        count: this.num(r.count),
        totalPoints: this.num(r.totalPoints),
        totalActivities: this.num(r.totalActivities),
      })),
      byRank: byRank.map((r) => ({
        rankName: r.rankName ?? 'Sin rango',
        rankCode: r.rankCode ?? null,
        count: this.num(r.count),
      })),
      topUsers: topUsers.map((r) => ({
        fullName: r.fullName,
        email: r.email,
        role: r.role,
        points: this.num(r.points),
        totalActivities: this.num(r.totalActivities),
        currentStreak: this.num(r.currentStreak),
        rankName: r.rankName ?? 'Sin rango',
      })),
    };
  }

  /**
   * Generate territories report.
   *
   * Antes se lanzaban 3 consultas por territorio (más de mil municipios en
   * Colombia). Ahora es una sola agregación.
   */
  async generateTerritoriesReport(campaignId: string, filters: ReportFiltersDto) {
    const { users, activities, territories, userTerritories } =
      await this.tables(campaignId);

    const territoryFilter = filters.territoryId
      ? Prisma.sql`WHERE t."id" = ${filters.territoryId}`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        t."id" AS "territoryId",
        t."name" AS "territoryName",
        t."type" AS "territoryType",
        (
          SELECT COUNT(*)
          FROM ${userTerritories} ut
          JOIN ${users} u ON ut."userId" = u."id"
          WHERE ut."territoryId" = t."id" AND u."status" = 'ACTIVE'
        ) AS "userCount",
        (
          SELECT COUNT(*)
          FROM ${activities} a
          WHERE a."territoryId" = t."id"
        ) AS "totalActivities",
        (
          SELECT COUNT(*)
          FROM ${activities} a
          WHERE a."territoryId" = t."id" AND a."status" = 'APPROVED'
        ) AS "approvedActivities",
        (
          SELECT COALESCE(SUM(u."points"), 0)
          FROM ${userTerritories} ut
          JOIN ${users} u ON ut."userId" = u."id"
          WHERE ut."territoryId" = t."id" AND u."status" = 'ACTIVE'
        ) AS "totalPoints"
      FROM ${territories} t
      ${territoryFilter}
      ORDER BY t."name" ASC
    `);

    const stats = rows.map((r) => ({
      territoryId: r.territoryId,
      territoryName: r.territoryName,
      territoryType: r.territoryType,
      userCount: this.num(r.userCount),
      totalActivities: this.num(r.totalActivities),
      approvedActivities: this.num(r.approvedActivities),
      totalPoints: this.num(r.totalPoints),
    }));

    return {
      campaign: await this.campaignHeader(campaignId),
      filters,
      generatedAt: new Date(),
      territories: stats,
      summary: {
        totalTerritories: stats.length,
        totalUsers: stats.reduce((sum, t) => sum + t.userCount, 0),
        totalActivities: stats.reduce((sum, t) => sum + t.totalActivities, 0),
        totalPoints: stats.reduce((sum, t) => sum + t.totalPoints, 0),
      },
    };
  }

  /**
   * Generate gamification report
   */
  async generateGamificationReport(
    campaignId: string,
    filters: ReportFiltersDto,
  ) {
    const { users, ranks, badges, userBadges } = await this.tables(campaignId);

    const [pointsDistribution, rankDistribution, badgeStats] = await Promise.all(
      [
        this.prisma.$queryRaw<any[]>(Prisma.sql`
          SELECT
            CASE
              WHEN u."points" = 0 THEN '0'
              WHEN u."points" BETWEEN 1 AND 100 THEN '1-100'
              WHEN u."points" BETWEEN 101 AND 500 THEN '101-500'
              WHEN u."points" BETWEEN 501 AND 1000 THEN '501-1000'
              WHEN u."points" BETWEEN 1001 AND 5000 THEN '1001-5000'
              ELSE '5000+'
            END AS "range",
            COUNT(*) AS "count"
          FROM ${users} u
          WHERE u."status" = 'ACTIVE'
          GROUP BY "range"
          ORDER BY MIN(u."points")
        `),
        this.prisma.$queryRaw<any[]>(Prisma.sql`
          SELECT
            r."name" AS "rankName",
            r."code" AS "rankCode",
            r."minPoints" AS "minPoints",
            r."maxPoints" AS "maxPoints",
            COUNT(u."id") AS "count"
          FROM ${ranks} r
          LEFT JOIN ${users} u
            ON u."currentRankId" = r."id" AND u."status" = 'ACTIVE'
          WHERE r."isActive" = true
          GROUP BY r."id", r."name", r."code", r."minPoints", r."maxPoints"
          ORDER BY r."minPoints"
        `),
        this.prisma.$queryRaw<any[]>(Prisma.sql`
          SELECT
            b."name" AS "badgeName",
            b."code" AS "badgeCode",
            b."description" AS "description",
            COUNT(ub."userId") AS "earnedCount"
          FROM ${badges} b
          LEFT JOIN ${userBadges} ub ON b."id" = ub."badgeId"
          WHERE b."isActive" = true
          GROUP BY b."id", b."name", b."code", b."description"
          ORDER BY "earnedCount" DESC
        `),
      ],
    );

    return {
      campaign: await this.campaignHeader(campaignId),
      filters,
      generatedAt: new Date(),
      pointsDistribution: pointsDistribution.map((r) => ({
        range: r.range,
        count: this.num(r.count),
      })),
      rankDistribution: rankDistribution.map((r) => ({
        rankName: r.rankName,
        rankCode: r.rankCode,
        minPoints: this.num(r.minPoints),
        maxPoints: r.maxPoints === null ? null : this.num(r.maxPoints),
        count: this.num(r.count),
      })),
      badgeStats: badgeStats.map((r) => ({
        badgeName: r.badgeName,
        badgeCode: r.badgeCode,
        description: r.description,
        earnedCount: this.num(r.earnedCount),
      })),
    };
  }

  /**
   * Get all available reports for a campaign
   */
  async getAvailableReports() {
    return [
      {
        type: ReportType.ACTIVITIES,
        name: 'Reporte de Actividades',
        description: 'Estadísticas y detalles de todas las actividades registradas',
      },
      {
        type: ReportType.USERS,
        name: 'Reporte de Usuarios',
        description: 'Información y métricas de usuarios activos',
      },
      {
        type: ReportType.TERRITORIES,
        name: 'Reporte de Territorios',
        description: 'Estadísticas por territorio geográfico',
      },
      {
        type: ReportType.GAMIFICATION,
        name: 'Reporte de Gamificación',
        description: 'Distribución de puntos, rangos e insignias',
      },
    ];
  }
}
