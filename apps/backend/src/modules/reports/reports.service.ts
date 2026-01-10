import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { ReportFiltersDto, ReportType } from './dto';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Generate activities report
   */
  async generateActivitiesReport(campaignId: string, filters: ReportFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters);
    const territoryFilter = filters.territoryId
      ? `AND a."territoryId" = '${filters.territoryId}'`
      : '';
    const userFilter = filters.userIds?.length
      ? `AND a."userId" IN (${filters.userIds.map(id => `'${id}'`).join(',')})`
      : '';

    const whereClause = `WHERE 1=1 ${dateFilter} ${territoryFilter} ${userFilter}`;

    // Summary statistics
    const summary = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        COUNT(*) as "totalActivities",
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as "approvedActivities",
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as "pendingActivities",
        COUNT(CASE WHEN status = 'REJECTED' THEN 1 END) as "rejectedActivities",
        SUM(CASE WHEN status = 'APPROVED' THEN points ELSE 0 END) as "totalPoints",
        COUNT(DISTINCT "userId") as "uniqueUsers"
      FROM "${campaign.schemaName}"."activities" a
      ${whereClause}
    `);

    // Activities by type
    const byType = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        at.name as "typeName",
        at.code as "typeCode",
        COUNT(*) as count,
        COUNT(CASE WHEN a.status = 'APPROVED' THEN 1 END) as approved,
        SUM(CASE WHEN a.status = 'APPROVED' THEN a.points ELSE 0 END) as "totalPoints"
      FROM "${campaign.schemaName}"."activities" a
      JOIN "${campaign.schemaName}"."activity_types" at ON a."activityTypeId" = at.id
      ${whereClause}
      GROUP BY at.name, at.code
      ORDER BY count DESC
    `);

    // Activities by territory (if applicable)
    const byTerritory = filters.territoryId
      ? null
      : await this.prisma.$queryRawUnsafe<any[]>(`
          SELECT
            t.name as "territoryName",
            t.type as "territoryType",
            COUNT(*) as count,
            COUNT(CASE WHEN a.status = 'APPROVED' THEN 1 END) as approved,
            SUM(CASE WHEN a.status = 'APPROVED' THEN a.points ELSE 0 END) as "totalPoints"
          FROM "${campaign.schemaName}"."activities" a
          LEFT JOIN "${campaign.schemaName}"."territories" t ON a."territoryId" = t.id
          ${whereClause}
          GROUP BY t.name, t.type
          ORDER BY count DESC
          LIMIT 20
        `);

    // Top performers
    const topPerformers = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        u."fullName",
        u.email,
        u.role,
        COUNT(*) as "activitiesCount",
        COUNT(CASE WHEN a.status = 'APPROVED' THEN 1 END) as "approvedCount",
        SUM(CASE WHEN a.status = 'APPROVED' THEN a.points ELSE 0 END) as "totalPoints"
      FROM "${campaign.schemaName}"."activities" a
      JOIN "${campaign.schemaName}"."users" u ON a."userId" = u.id
      ${whereClause}
      GROUP BY u."fullName", u.email, u.role
      ORDER BY "totalPoints" DESC
      LIMIT 20
    `);

    // Detailed activities if requested
    let detailedActivities = null;
    if (filters.includeDetails) {
      detailedActivities = await this.prisma.$queryRawUnsafe<any[]>(`
        SELECT
          a.id,
          a.title,
          a.description,
          a.status,
          a.points,
          a."createdAt",
          a."approvedAt",
          u."fullName" as "userName",
          u.email as "userEmail",
          at.name as "activityType",
          t.name as "territoryName"
        FROM "${campaign.schemaName}"."activities" a
        JOIN "${campaign.schemaName}"."users" u ON a."userId" = u.id
        JOIN "${campaign.schemaName}"."activity_types" at ON a."activityTypeId" = at.id
        LEFT JOIN "${campaign.schemaName}"."territories" t ON a."territoryId" = t.id
        ${whereClause}
        ORDER BY a."createdAt" DESC
        LIMIT 1000
      `);
    }

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
      },
      filters,
      generatedAt: new Date(),
      summary: summary[0],
      byType,
      byTerritory,
      topPerformers,
      detailedActivities,
    };
  }

  /**
   * Generate users report
   */
  async generateUsersReport(campaignId: string, filters: ReportFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const dateFilter = this.buildDateFilter(filters, 'u."createdAt"');
    const territoryFilter = filters.territoryId
      ? `AND EXISTS (SELECT 1 FROM "${campaign.schemaName}"."user_territories" ut WHERE ut."userId" = u.id AND ut."territoryId" = '${filters.territoryId}')`
      : '';
    const roleFilter = filters.role ? `AND u.role = '${filters.role}'` : '';

    const whereClause = `WHERE u.status = 'ACTIVE' ${dateFilter} ${territoryFilter} ${roleFilter}`;

    // Summary statistics
    const summary = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        COUNT(*) as "totalUsers",
        SUM(u.points) as "totalPoints",
        SUM(u."totalActivities") as "totalActivities",
        AVG(u.points) as "avgPoints",
        AVG(u."totalActivities") as "avgActivities"
      FROM "${campaign.schemaName}"."users" u
      ${whereClause}
    `);

    // Users by role
    const byRole = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        u.role,
        COUNT(*) as count,
        SUM(u.points) as "totalPoints",
        SUM(u."totalActivities") as "totalActivities"
      FROM "${campaign.schemaName}"."users" u
      ${whereClause}
      GROUP BY u.role
      ORDER BY count DESC
    `);

    // Users by rank
    const byRank = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        r.name as "rankName",
        r.code as "rankCode",
        COUNT(*) as count
      FROM "${campaign.schemaName}"."users" u
      LEFT JOIN "${campaign.schemaName}"."ranks" r ON u."rankId" = r.id
      ${whereClause}
      GROUP BY r.name, r.code
      ORDER BY count DESC
    `);

    // Top users by points
    const topUsers = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        u."fullName",
        u.email,
        u.role,
        u.points,
        u."totalActivities",
        u."currentStreak",
        r.name as "rankName"
      FROM "${campaign.schemaName}"."users" u
      LEFT JOIN "${campaign.schemaName}"."ranks" r ON u."rankId" = r.id
      ${whereClause}
      ORDER BY u.points DESC
      LIMIT 50
    `);

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
      },
      filters,
      generatedAt: new Date(),
      summary: summary[0],
      byRole,
      byRank,
      topUsers,
    };
  }

  /**
   * Generate territories report
   */
  async generateTerritoriesReport(campaignId: string, filters: ReportFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    const territories = await this.prisma.territory.findMany({
      where: filters.territoryId ? { id: filters.territoryId } : undefined,
    });

    const stats = await Promise.all(
      territories.map(async (territory) => {
        const [users, activities, points] = await Promise.all([
          this.prisma.$queryRawUnsafe<any[]>(`
            SELECT COUNT(*) as count
            FROM "${campaign.schemaName}"."user_territories" ut
            JOIN "${campaign.schemaName}"."users" u ON ut."userId" = u.id
            WHERE ut."territoryId" = '${territory.id}' AND u.status = 'ACTIVE'
          `),
          this.prisma.$queryRawUnsafe<any[]>(`
            SELECT
              COUNT(*) as count,
              COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved
            FROM "${campaign.schemaName}"."activities"
            WHERE "territoryId" = '${territory.id}'
          `),
          this.prisma.$queryRawUnsafe<any[]>(`
            SELECT COALESCE(SUM(u.points), 0) as total
            FROM "${campaign.schemaName}"."user_territories" ut
            JOIN "${campaign.schemaName}"."users" u ON ut."userId" = u.id
            WHERE ut."territoryId" = '${territory.id}' AND u.status = 'ACTIVE'
          `),
        ]);

        return {
          territoryId: territory.id,
          territoryName: territory.name,
          territoryType: territory.type,
          userCount: parseInt(users[0].count || '0'),
          totalActivities: parseInt(activities[0].count || '0'),
          approvedActivities: parseInt(activities[0].approved || '0'),
          totalPoints: parseInt(points[0].total || '0'),
        };
      }),
    );

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
      },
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
  async generateGamificationReport(campaignId: string, filters: ReportFiltersDto) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');

    // Points distribution
    const pointsDistribution = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        CASE
          WHEN points = 0 THEN '0'
          WHEN points BETWEEN 1 AND 100 THEN '1-100'
          WHEN points BETWEEN 101 AND 500 THEN '101-500'
          WHEN points BETWEEN 501 AND 1000 THEN '501-1000'
          WHEN points BETWEEN 1001 AND 5000 THEN '1001-5000'
          ELSE '5000+'
        END as range,
        COUNT(*) as count
      FROM "${campaign.schemaName}"."users"
      WHERE status = 'ACTIVE'
      GROUP BY range
      ORDER BY MIN(points)
    `);

    // Rank distribution
    const rankDistribution = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        r.name as "rankName",
        r.code as "rankCode",
        r."minPoints",
        r."maxPoints",
        COUNT(u.id) as count
      FROM "${campaign.schemaName}"."ranks" r
      LEFT JOIN "${campaign.schemaName}"."users" u ON u."rankId" = r.id AND u.status = 'ACTIVE'
      WHERE r."isActive" = true
      GROUP BY r.id, r.name, r.code, r."minPoints", r."maxPoints"
      ORDER BY r."minPoints"
    `);

    // Badge statistics
    const badgeStats = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT
        b.name as "badgeName",
        b.code as "badgeCode",
        b.description,
        COUNT(ub.id) as "earnedCount"
      FROM "${campaign.schemaName}"."badges" b
      LEFT JOIN "${campaign.schemaName}"."user_badges" ub ON b.id = ub."badgeId"
      WHERE b."isActive" = true
      GROUP BY b.id, b.name, b.code, b.description
      ORDER BY "earnedCount" DESC
    `);

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
      },
      filters,
      generatedAt: new Date(),
      pointsDistribution,
      rankDistribution,
      badgeStats,
    };
  }

  /**
   * Helper method to build date filter
   */
  private buildDateFilter(filters: ReportFiltersDto, column: string = '"createdAt"'): string {
    const conditions: string[] = [];

    if (filters.dateFrom) {
      conditions.push(`AND ${column} >= '${new Date(filters.dateFrom).toISOString()}'`);
    }

    if (filters.dateTo) {
      conditions.push(`AND ${column} <= '${new Date(filters.dateTo).toISOString()}'`);
    }

    return conditions.join(' ');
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
