import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { AnalyticsFiltersDto } from './dto';

/**
 * Analítica de campaña.
 *
 * Todas las consultas son parametrizadas: los filtros provienen de la query
 * string y antes se concatenaban directamente en el SQL.
 */
@Injectable()
export class AnalyticsService {
  private static readonly DEFAULT_LEADERBOARD_LIMIT = 50;
  private static readonly DEFAULT_RECENT_LIMIT = 20;
  private static readonly MAX_LIMIT = 200;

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
      userTerritories: Prisma.raw(`"${schema}"."user_territories"`),
      territories: Prisma.raw(`"${schema}"."territories"`),
      ranks: Prisma.raw(`"${schema}"."ranks"`),
    };
  }

  /** Condiciones de fecha sobre la columna indicada. */
  private dateConditions(
    filters: AnalyticsFiltersDto,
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

  private territoryCondition(
    filters: AnalyticsFiltersDto,
    userTerritories: Prisma.Sql,
    userAlias: Prisma.Sql,
  ): Prisma.Sql[] {
    if (!filters.territoryId) {
      return [];
    }

    return [
      Prisma.sql`EXISTS (
        SELECT 1 FROM ${userTerritories} ut
        WHERE ut."userId" = ${userAlias}."id"
          AND ut."territoryId" = ${filters.territoryId}
      )`,
    ];
  }

  private roleCondition(
    filters: AnalyticsFiltersDto,
    column: Prisma.Sql,
  ): Prisma.Sql[] {
    return filters.role ? [Prisma.sql`${column} = ${filters.role}`] : [];
  }

  /** Une condiciones en un `WHERE`, o devuelve SQL vacío si no hay ninguna. */
  private where(conditions: Prisma.Sql[]): Prisma.Sql {
    return conditions.length > 0
      ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
      : Prisma.empty;
  }

  private clampLimit(limit: number | undefined, fallback: number): number {
    if (!Number.isFinite(limit as number) || (limit as number) <= 0) {
      return fallback;
    }

    return Math.min(Math.floor(limit as number), AnalyticsService.MAX_LIMIT);
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined) {
      return 0;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  async getCampaignOverview(campaignId: string, filters: AnalyticsFiltersDto) {
    const { users, activities, userTerritories } = await this.tables(campaignId);

    const userConditions = [
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const activityConditions = this.dateConditions(
      filters,
      Prisma.sql`a."createdAt"`,
    );

    const [userTotals, activityTotals] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          COUNT(*) AS "total",
          COUNT(*) FILTER (WHERE u."lastActiveAt" >= NOW() - INTERVAL '30 days') AS "active",
          COALESCE(SUM(u."points"), 0) AS "points"
        FROM ${users} u
        ${this.where(userConditions)}
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT COUNT(*) AS "total"
        FROM ${activities} a
        ${this.where(activityConditions)}
      `),
    ]);

    return {
      totalUsers: this.toNumber(userTotals[0]?.total),
      activeUsers: this.toNumber(userTotals[0]?.active),
      totalActivities: this.toNumber(activityTotals[0]?.total),
      totalPoints: this.toNumber(userTotals[0]?.points),
    };
  }

  async getUserStats(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const { users, userTerritories, ranks } = await this.tables(campaignId);

    const conditions = [
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const [byRole, byRank] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT u."role" AS "role", COUNT(*) AS "count"
        FROM ${users} u
        ${this.where(conditions)}
        GROUP BY u."role"
        ORDER BY count DESC
      `),
      // El rango vive en `ranks`; antes se agrupaba por una columna
      // inexistente ("currentRank") y la consulta fallaba con 42703.
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT r."name" AS "rank", COUNT(*) AS "count"
        FROM ${users} u
        JOIN ${ranks} r ON r."id" = u."currentRankId"
        ${this.where(conditions)}
        GROUP BY r."name", r."order"
        ORDER BY r."order" ASC
      `),
    ]);

    return {
      byRole: byRole.map((r) => ({
        role: r.role,
        count: this.toNumber(r.count),
      })),
      byRank: byRank.map((r) => ({
        rank: r.rank,
        count: this.toNumber(r.count),
      })),
    };
  }

  async getActivityStats(campaignId: string, filters: AnalyticsFiltersDto) {
    const { users, activities } = await this.tables(campaignId);

    const activityConditions = this.dateConditions(
      filters,
      Prisma.sql`a."createdAt"`,
    );

    const territoryConditions = filters.territoryId
      ? [Prisma.sql`a."territoryId" = ${filters.territoryId}`]
      : [];

    const conditions = [...activityConditions, ...territoryConditions];

    const [byStatus, topPerformers] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT a."status" AS "status", COUNT(*) AS "count"
        FROM ${activities} a
        ${this.where(conditions)}
        GROUP BY a."status"
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          u."id" AS "id",
          u."fullName" AS "fullName",
          u."email" AS "email",
          COUNT(a."id") AS "activityCount",
          COALESCE(SUM(a."points"), 0) AS "totalPoints"
        FROM ${users} u
        JOIN ${activities} a ON u."id" = a."userId"
        ${this.where([...conditions, Prisma.sql`a."status" = 'APPROVED'`])}
        GROUP BY u."id", u."fullName", u."email"
        ORDER BY "totalPoints" DESC
        LIMIT 10
      `),
    ]);

    return {
      byStatus: byStatus.map((s) => ({
        status: s.status,
        count: this.toNumber(s.count),
      })),
      topPerformers: topPerformers.map((p) => ({
        userId: p.id,
        fullName: p.fullName,
        email: p.email,
        activityCount: this.toNumber(p.activityCount),
        totalPoints: this.toNumber(p.totalPoints),
      })),
    };
  }

  async getRecruitmentStats(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { users, userTerritories } = await this.tables(campaignId);

    const conditions = [
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const [byLevel, topRecruiters] = await Promise.all([
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT u."hierarchyLevel" AS "level", COUNT(*) AS "count"
        FROM ${users} u
        ${this.where(conditions)}
        GROUP BY u."hierarchyLevel"
        ORDER BY u."hierarchyLevel"
      `),
      this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT
          u."id" AS "id",
          u."fullName" AS "fullName",
          u."email" AS "email",
          COUNT(sub."id") AS "recruits"
        FROM ${users} u
        JOIN ${users} sub ON sub."recruitedBy" = u."id"
        ${this.where(conditions)}
        GROUP BY u."id", u."fullName", u."email"
        ORDER BY recruits DESC
        LIMIT 10
      `),
    ]);

    return {
      byLevel: byLevel.map((l) => ({
        level: this.toNumber(l.level),
        count: this.toNumber(l.count),
      })),
      topRecruiters: topRecruiters.map((r) => ({
        userId: r.id,
        fullName: r.fullName,
        email: r.email,
        recruits: this.toNumber(r.recruits),
      })),
    };
  }

  /**
   * Estadísticas por territorio.
   *
   * Antes se recorrían todos los territorios (más de mil municipios) lanzando
   * dos consultas por cada uno. Ahora son dos agregaciones.
   */
  async getTerritoryStats(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { users, activities, userTerritories, territories } =
      await this.tables(campaignId);

    const userDateConditions = this.dateConditions(
      filters,
      Prisma.sql`u."createdAt"`,
    );
    const activityDateConditions = this.dateConditions(
      filters,
      Prisma.sql`a."createdAt"`,
    );

    const territoryFilter = filters.territoryId
      ? Prisma.sql`WHERE t."id" = ${filters.territoryId}`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        t."id" AS "territoryId",
        t."name" AS "territoryName",
        (
          SELECT COUNT(*)
          FROM ${userTerritories} ut
          JOIN ${users} u ON u."id" = ut."userId"
          WHERE ut."territoryId" = t."id"
          ${
            userDateConditions.length
              ? Prisma.sql`AND ${Prisma.join(userDateConditions, ' AND ')}`
              : Prisma.empty
          }
        ) AS "userCount",
        (
          SELECT COUNT(*)
          FROM ${activities} a
          WHERE a."territoryId" = t."id"
          ${
            activityDateConditions.length
              ? Prisma.sql`AND ${Prisma.join(activityDateConditions, ' AND ')}`
              : Prisma.empty
          }
        ) AS "activityCount"
      FROM ${territories} t
      ${territoryFilter}
      ORDER BY t."name" ASC
    `);

    return rows.map((r) => ({
      territoryId: r.territoryId,
      territoryName: r.territoryName,
      userCount: this.toNumber(r.userCount),
      activityCount: this.toNumber(r.activityCount),
    }));
  }

  async getUserGrowthTimeline(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { users, userTerritories } = await this.tables(campaignId);

    const dateConditions = this.dateConditions(
      filters,
      Prisma.sql`u."createdAt"`,
    );

    // Sin filtros de fecha se muestran los últimos 30 días.
    const defaultRange =
      dateConditions.length === 0
        ? [Prisma.sql`u."createdAt" >= NOW() - INTERVAL '30 days'`]
        : [];

    const conditions = [
      ...defaultRange,
      ...dateConditions,
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT DATE_TRUNC('day', u."createdAt") AS "date", COUNT(*) AS "count"
      FROM ${users} u
      ${this.where(conditions)}
      GROUP BY DATE_TRUNC('day', u."createdAt")
      ORDER BY date ASC
    `);

    return rows.map((r) => ({
      date: r.date,
      count: this.toNumber(r.count),
    }));
  }

  async getActivitiesTimeline(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { activities } = await this.tables(campaignId);

    const dateConditions = this.dateConditions(
      filters,
      Prisma.sql`a."createdAt"`,
    );

    const defaultRange =
      dateConditions.length === 0
        ? [Prisma.sql`a."createdAt" >= NOW() - INTERVAL '30 days'`]
        : [];

    const conditions = [
      ...defaultRange,
      ...dateConditions,
      ...(filters.territoryId
        ? [Prisma.sql`a."territoryId" = ${filters.territoryId}`]
        : []),
    ];

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        DATE_TRUNC('day', a."createdAt") AS "date",
        a."status" AS "status",
        COUNT(*) AS "count"
      FROM ${activities} a
      ${this.where(conditions)}
      GROUP BY DATE_TRUNC('day', a."createdAt"), a."status"
      ORDER BY date ASC
    `);

    return rows.map((r) => ({
      date: r.date,
      status: r.status,
      count: this.toNumber(r.count),
    }));
  }

  async getPointsDistribution(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { users, userTerritories } = await this.tables(campaignId);

    const conditions = [
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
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
      ${this.where(conditions)}
      GROUP BY "range"
      ORDER BY MIN(u."points")
    `);

    return rows.map((r) => ({
      range: r.range,
      count: this.toNumber(r.count),
    }));
  }

  async getLeaderboard(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
    limit?: number,
  ) {
    const { users, userTerritories } = await this.tables(campaignId);

    const conditions = [
      Prisma.sql`u."status" = 'ACTIVE'`,
      ...this.dateConditions(filters, Prisma.sql`u."createdAt"`),
      ...this.territoryCondition(filters, userTerritories, Prisma.sql`u`),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        u."id",
        u."fullName",
        u."email",
        u."role",
        u."points",
        u."totalActivities",
        u."currentStreak",
        u."longestStreak"
      FROM ${users} u
      ${this.where(conditions)}
      ORDER BY u."points" DESC
      LIMIT ${this.clampLimit(limit, AnalyticsService.DEFAULT_LEADERBOARD_LIMIT)}
    `);

    return rows.map((r, index) => ({
      rank: index + 1,
      userId: r.id,
      fullName: r.fullName,
      email: r.email,
      role: r.role,
      points: this.toNumber(r.points),
      totalActivities: this.toNumber(r.totalActivities),
      currentStreak: this.toNumber(r.currentStreak),
      longestStreak: this.toNumber(r.longestStreak),
    }));
  }

  async getRecentActivities(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
    limit?: number,
  ) {
    const { users, activities, activityTypes } = await this.tables(campaignId);

    const conditions = [
      ...this.dateConditions(filters, Prisma.sql`a."createdAt"`),
      ...(filters.territoryId
        ? [Prisma.sql`a."territoryId" = ${filters.territoryId}`]
        : []),
      ...this.roleCondition(filters, Prisma.sql`u."role"`),
    ];

    // `category` pertenece a activity_types, no a activities.
    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        a."id",
        a."title",
        a."description",
        atype."category" AS "category",
        a."status",
        a."points",
        a."createdAt",
        u."fullName" AS "userName",
        u."email" AS "userEmail"
      FROM ${activities} a
      JOIN ${users} u ON a."userId" = u."id"
      JOIN ${activityTypes} atype ON atype."id" = a."activityTypeId"
      ${this.where(conditions)}
      ORDER BY a."createdAt" DESC
      LIMIT ${this.clampLimit(limit, AnalyticsService.DEFAULT_RECENT_LIMIT)}
    `);

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      category: r.category,
      status: r.status,
      points: this.toNumber(r.points),
      createdAt: r.createdAt,
      user: {
        fullName: r.userName,
        email: r.userEmail,
      },
    }));
  }

  async getActivitiesByCategory(
    campaignId: string,
    filters: AnalyticsFiltersDto = {},
  ) {
    const { activities, activityTypes } = await this.tables(campaignId);

    const conditions = [
      Prisma.sql`a."status" = 'APPROVED'`,
      ...this.dateConditions(filters, Prisma.sql`a."createdAt"`),
      ...(filters.territoryId
        ? [Prisma.sql`a."territoryId" = ${filters.territoryId}`]
        : []),
    ];

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        atype."category" AS "category",
        COUNT(*) AS "count",
        COALESCE(SUM(a."points"), 0) AS "totalPoints",
        COALESCE(AVG(a."points"), 0) AS "avgPoints"
      FROM ${activities} a
      JOIN ${activityTypes} atype ON atype."id" = a."activityTypeId"
      ${this.where(conditions)}
      GROUP BY atype."category"
      ORDER BY count DESC
    `);

    return rows.map((r) => ({
      category: r.category,
      count: this.toNumber(r.count),
      totalPoints: this.toNumber(r.totalPoints),
      avgPoints: this.toNumber(r.avgPoints).toFixed(2),
    }));
  }
}
