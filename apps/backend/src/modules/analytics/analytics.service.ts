import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AnalyticsFiltersDto } from './dto';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Construye filtros SQL WHERE basados en el DTO de filtros
   */
  private buildDateFilter(filters: AnalyticsFiltersDto, dateColumn: string = 'createdAt'): string {
    const conditions: string[] = [];

    if (filters.dateFrom) {
      conditions.push(`"${dateColumn}" >= '${new Date(filters.dateFrom).toISOString()}'`);
    }

    if (filters.dateTo) {
      conditions.push(`"${dateColumn}" <= '${new Date(filters.dateTo).toISOString()}'`);
    }

    return conditions.length > 0 ? conditions.join(' AND ') : '';
  }

  private buildTerritoryFilter(filters: AnalyticsFiltersDto, schema: string): string {
    if (!filters.territoryId) return '';

    return `EXISTS (
      SELECT 1 FROM "${schema}"."user_territories" ut
      WHERE ut."userId" = u."id" AND ut."territoryId" = '${filters.territoryId}'
    )`;
  }

  private buildRoleFilter(filters: AnalyticsFiltersDto): string {
    if (!filters.role) return '';
    return `"role" = '${filters.role}'`;
  }

  private buildWhereClause(filters: string[]): string {
    const validFilters = filters.filter(f => f.length > 0);
    return validFilters.length > 0 ? `WHERE ${validFilters.join(' AND ')}` : '';
  }

  async getCampaignOverview(campaignId: string, filters: AnalyticsFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const { dateFrom, dateTo } = filters;
    const whereDate: any = {};
    if (dateFrom) whereDate.gte = new Date(dateFrom);
    if (dateTo) whereDate.lte = new Date(dateTo);

    const [totalUsers, activeUsers, totalActivities, totalPoints] = await Promise.all([
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT COUNT(*) as count FROM "${campaign.schemaName}"."users"`
      ),
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT COUNT(*) as count FROM "${campaign.schemaName}"."users" 
         WHERE "lastActiveAt" >= NOW() - INTERVAL '30 days'`
      ),
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT COUNT(*) as count FROM "${campaign.schemaName}"."activities"`
      ),
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT SUM("points") as total FROM "${campaign.schemaName}"."users"`
      ),
    ]);

    return {
      totalUsers: parseInt(totalUsers[0].count),
      activeUsers: parseInt(activeUsers[0].count),
      totalActivities: parseInt(totalActivities[0].count),
      totalPoints: parseInt(totalPoints[0].total || '0'),
    };
  }

  async getUserStats(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = this.buildTerritoryFilter(filters, campaign.schemaName);
    const whereClause = this.buildWhereClause([dateFilter, territoryFilter]);

    const byRole = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT "role", COUNT(*) as count
       FROM "${campaign.schemaName}"."users" u
       ${whereClause}
       GROUP BY "role"
       ORDER BY count DESC`
    );

    const byRank = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT "currentRank", COUNT(*) as count
       FROM "${campaign.schemaName}"."users" u
       ${whereClause ? whereClause + ' AND' : 'WHERE'} "currentRank" IS NOT NULL
       GROUP BY "currentRank"
       ORDER BY count DESC`
    );

    return {
      byRole: byRole.map(r => ({ role: r.role, count: parseInt(r.count) })),
      byRank: byRank.map(r => ({ rank: r.currentRank, count: parseInt(r.count) })),
    };
  }

  async getActivityStats(campaignId: string, filters: AnalyticsFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const [byStatus, topPerformers] = await Promise.all([
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT "status", COUNT(*) as count 
         FROM "${campaign.schemaName}"."activities" 
         GROUP BY "status"`
      ),
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT u."id", u."fullName", u."email", COUNT(a."id") as activityCount, SUM(a."points") as totalPoints
         FROM "${campaign.schemaName}"."users" u
         JOIN "${campaign.schemaName}"."activities" a ON u."id" = a."userId"
         WHERE a."status" = 'APPROVED'
         GROUP BY u."id", u."fullName", u."email"
         ORDER BY totalPoints DESC
         LIMIT 10`
      ),
    ]);

    return {
      byStatus: byStatus.map(s => ({ status: s.status, count: parseInt(s.count) })),
      topPerformers: topPerformers.map(p => ({
        userId: p.id,
        fullName: p.fullName,
        email: p.email,
        activityCount: parseInt(p.activitycount),
        totalPoints: parseInt(p.totalpoints),
      })),
    };
  }

  async getRecruitmentStats(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = this.buildTerritoryFilter(filters, campaign.schemaName);
    const whereClause = this.buildWhereClause([dateFilter, territoryFilter]);

    const [recruitmentTree, topRecruiters] = await Promise.all([
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT "hierarchyLevel", COUNT(*) as count
         FROM "${campaign.schemaName}"."users" u
         ${whereClause}
         GROUP BY "hierarchyLevel"
         ORDER BY "hierarchyLevel"`
      ),
      this.prisma.$queryRawUnsafe<any[]>(
        `SELECT u."id", u."fullName", u."email",
         (SELECT COUNT(*) FROM "${campaign.schemaName}"."users" sub WHERE sub."recruitedBy" = u."id"${dateFilter ? ` AND ${dateFilter}` : ''}) as recruits
         FROM "${campaign.schemaName}"."users" u
         WHERE EXISTS (SELECT 1 FROM "${campaign.schemaName}"."users" sub2 WHERE sub2."recruitedBy" = u."id"${dateFilter ? ` AND ${dateFilter}` : ''})
         ${territoryFilter ? (whereClause ? 'AND ' : 'WHERE ') + territoryFilter : ''}
         ORDER BY recruits DESC
         LIMIT 10`
      ),
    ]);

    return {
      byLevel: recruitmentTree.map(l => ({
        level: parseInt(l.hierarchyLevel),
        count: parseInt(l.count)
      })),
      topRecruiters: topRecruiters.map(r => ({
        userId: r.id,
        fullName: r.fullName,
        email: r.email,
        recruits: parseInt(r.recruits),
      })),
    };
  }

  async getTerritoryStats(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const territories = await this.prisma.territory.findMany({
      // Remove where clause as Territory doesn't have campaignId
    });

    const dateFilter = this.buildDateFilter(filters);
    const userDateFilter = dateFilter ? `AND ${dateFilter}` : '';
    const activityDateFilter = dateFilter ? `AND ${dateFilter}` : '';

    const stats = await Promise.all(
      territories.map(async (territory) => {
        const [users, activities] = await Promise.all([
          this.prisma.$queryRawUnsafe<any[]>(
            `SELECT COUNT(*) as count FROM "${campaign.schemaName}"."users"
             WHERE "currentTerritoryId" = '${territory.id}' ${userDateFilter}`
          ),
          this.prisma.$queryRawUnsafe<any[]>(
            `SELECT COUNT(*) as count FROM "${campaign.schemaName}"."activities"
             WHERE "territoryId" = '${territory.id}' ${activityDateFilter}`
          ),
        ]);

        return {
          territoryId: territory.id,
          territoryName: territory.name,
          userCount: parseInt(users[0].count),
          activityCount: parseInt(activities[0].count),
        };
      })
    );

    return stats;
  }

  async getUserGrowthTimeline(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = this.buildTerritoryFilter(filters, campaign.schemaName);
    const roleFilter = this.buildRoleFilter(filters);

    // Default to last 30 days if no date filters provided
    const defaultDateFilter = !filters.dateFrom && !filters.dateTo
      ? '"createdAt" >= NOW() - INTERVAL \'30 days\''
      : '';

    const whereClause = this.buildWhereClause([
      defaultDateFilter,
      dateFilter,
      territoryFilter,
      roleFilter
    ]);

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        DATE_TRUNC('day', "createdAt") as date,
        COUNT(*) as count
       FROM "${campaign.schemaName}"."users" u
       ${whereClause}
       GROUP BY DATE_TRUNC('day', "createdAt")
       ORDER BY date ASC`
    );

    return result.map(r => ({
      date: r.date,
      count: parseInt(r.count),
    }));
  }

  async getActivitiesTimeline(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = filters.territoryId
      ? `"territoryId" = '${filters.territoryId}'`
      : '';

    // Default to last 30 days if no date filters provided
    const defaultDateFilter = !filters.dateFrom && !filters.dateTo
      ? '"createdAt" >= NOW() - INTERVAL \'30 days\''
      : '';

    const whereClause = this.buildWhereClause([
      defaultDateFilter,
      dateFilter,
      territoryFilter
    ]);

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        DATE_TRUNC('day', "createdAt") as date,
        "status",
        COUNT(*) as count
       FROM "${campaign.schemaName}"."activities"
       ${whereClause}
       GROUP BY DATE_TRUNC('day', "createdAt"), "status"
       ORDER BY date ASC`
    );

    return result.map(r => ({
      date: r.date,
      status: r.status,
      count: parseInt(r.count),
    }));
  }

  async getPointsDistribution(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = this.buildTerritoryFilter(filters, campaign.schemaName);
    const roleFilter = this.buildRoleFilter(filters);
    const whereClause = this.buildWhereClause([dateFilter, territoryFilter, roleFilter]);

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        CASE
          WHEN points = 0 THEN '0'
          WHEN points BETWEEN 1 AND 100 THEN '1-100'
          WHEN points BETWEEN 101 AND 500 THEN '101-500'
          WHEN points BETWEEN 501 AND 1000 THEN '501-1000'
          WHEN points BETWEEN 1001 AND 5000 THEN '1001-5000'
          ELSE '5000+'
        END as range,
        COUNT(*) as count
       FROM "${campaign.schemaName}"."users" u
       ${whereClause}
       GROUP BY range
       ORDER BY MIN(points)`
    );

    return result.map(r => ({
      range: r.range,
      count: parseInt(r.count),
    }));
  }

  async getLeaderboard(campaignId: string, filters: AnalyticsFiltersDto = {}, limit: number = 50) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = this.buildTerritoryFilter(filters, campaign.schemaName);
    const roleFilter = this.buildRoleFilter(filters);

    const additionalFilters = this.buildWhereClause([dateFilter, territoryFilter, roleFilter]);
    const whereClause = additionalFilters
      ? `WHERE "status" = 'ACTIVE' AND ${additionalFilters.replace('WHERE ', '')}`
      : `WHERE "status" = 'ACTIVE'`;

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        "id",
        "fullName",
        "email",
        "role",
        "points",
        "totalActivities",
        "currentStreak",
        "longestStreak"
       FROM "${campaign.schemaName}"."users" u
       ${whereClause}
       ORDER BY "points" DESC
       LIMIT ${limit}`
    );

    return result.map((r, index) => ({
      rank: index + 1,
      userId: r.id,
      fullName: r.fullName,
      email: r.email,
      role: r.role,
      points: parseInt(r.points),
      totalActivities: parseInt(r.totalActivities),
      currentStreak: parseInt(r.currentStreak),
      longestStreak: parseInt(r.longestStreak),
    }));
  }

  async getRecentActivities(campaignId: string, filters: AnalyticsFiltersDto = {}, limit: number = 20) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters, 'a."createdAt"');
    const territoryFilter = filters.territoryId
      ? `a."territoryId" = '${filters.territoryId}'`
      : '';
    const roleFilter = filters.role
      ? `u."role" = '${filters.role}'`
      : '';

    const whereClause = this.buildWhereClause([dateFilter, territoryFilter, roleFilter]);

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        a."id",
        a."title",
        a."description",
        a."category",
        a."status",
        a."points",
        a."createdAt",
        u."fullName" as "userName",
        u."email" as "userEmail"
       FROM "${campaign.schemaName}"."activities" a
       JOIN "${campaign.schemaName}"."users" u ON a."userId" = u."id"
       ${whereClause}
       ORDER BY a."createdAt" DESC
       LIMIT ${limit}`
    );

    return result.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      category: r.category,
      status: r.status,
      points: parseInt(r.points),
      createdAt: r.createdAt,
      user: {
        fullName: r.userName,
        email: r.userEmail,
      },
    }));
  }

  async getActivitiesByCategory(campaignId: string, filters: AnalyticsFiltersDto = {}) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = filters.territoryId
      ? `"territoryId" = '${filters.territoryId}'`
      : '';

    const additionalFilters = this.buildWhereClause([dateFilter, territoryFilter]);
    const whereClause = additionalFilters
      ? `WHERE "status" = 'APPROVED' AND ${additionalFilters.replace('WHERE ', '')}`
      : `WHERE "status" = 'APPROVED'`;

    const result = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT
        "category",
        COUNT(*) as count,
        SUM("points") as totalPoints,
        AVG("points") as avgPoints
       FROM "${campaign.schemaName}"."activities"
       ${whereClause}
       GROUP BY "category"
       ORDER BY count DESC`
    );

    return result.map(r => ({
      category: r.category,
      count: parseInt(r.count),
      totalPoints: parseInt(r.totalpoints || '0'),
      avgPoints: parseFloat(r.avgpoints || '0').toFixed(2),
    }));
  }
}
