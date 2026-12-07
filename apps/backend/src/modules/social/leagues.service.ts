import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { PointsService } from '../gamification/services/points.service';
import {
  addDays,
  bogotaDayStartInstant,
  getBogotaDay,
  getBogotaWeekStart,
  toDayKey,
} from '../gamification/utils/bogota-time';
import { FeedService } from './feed.service';
import {
  assignLeagueGroups,
  LeagueTier,
  LEAGUE_TIERS,
  tierForRankOrder,
} from './utils/league-groups';

export const PODIUM_SIZE = 3;
export const PODIUM_BONUS = [30, 20, 10];
const TEAMS_TOP = 20;

interface CohortRow {
  userId: string;
  fullName: string;
  rankColor: string | null;
  rankOrder: number | null;
  weeklyPoints: number;
}

export interface LeagueMember {
  userId: string;
  fullName: string;
  rankColor: string | null;
  weeklyPoints: number;
  position: number;
  isMe: boolean;
}

export interface LeagueResponse {
  tier: LeagueTier;
  weekStart: string;
  weekEndsAt: string;
  members: LeagueMember[];
  podiumSize: number;
}

export interface TeamRow {
  leaderId: string;
  leaderName: string;
  members: number;
  weeklyPoints: number;
  avgPerMember: number;
  position: number;
}

export interface WeekRange {
  weekStart: Date; // lunes (día Bogotá a medianoche UTC)
  weekKey: string; // YYYY-MM-DD
  start: Date; // instante real de inicio
  end: Date; // instante real de cierre (exclusivo)
}

/** Semana (lunes 00:00 Bogotá) a la que pertenece el instante dado. */
export function getWeekRange(now: Date = new Date()): WeekRange {
  const weekStart = getBogotaWeekStart(getBogotaDay(now));
  return {
    weekStart,
    weekKey: toDayKey(weekStart),
    start: bogotaDayStartInstant(weekStart),
    end: bogotaDayStartInstant(addDays(weekStart, 7)),
  };
}

/** Ordena por puntos desc con desempate estable por id. */
function rankByPoints<T extends { weeklyPoints: number; userId: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) =>
    b.weeklyPoints !== a.weeklyPoints
      ? b.weeklyPoints - a.weeklyPoints
      : a.userId < b.userId
        ? -1
        : 1
  );
}

@Injectable()
export class LeaguesService {
  private readonly logger = new Logger(LeaguesService.name);

  constructor(
    private prisma: PrismaService,
    private pointsService: PointsService,
    private feedService: FeedService
  ) {}

  /** Usuarios activos con sus puntos de la semana, en una sola consulta agregada. */
  private async loadCohort(range: WeekRange): Promise<CohortRow[]> {
    return this.prisma.$queryRaw<CohortRow[]>(Prisma.sql`
      SELECT u."id" AS "userId",
             u."fullName" AS "fullName",
             r."color" AS "rankColor",
             r."order" AS "rankOrder",
             COALESCE(SUM(pt."amount"), 0)::int AS "weeklyPoints"
      FROM "users" u
      LEFT JOIN "ranks" r ON r."id" = u."currentRankId"
      LEFT JOIN "points_transactions" pt
        ON pt."userId" = u."id"
       AND pt."amount" > 0
       AND pt."createdAt" >= ${range.start}
       AND pt."createdAt" < ${range.end}
      WHERE u."status" = 'ACTIVE'
      GROUP BY u."id", u."fullName", r."color", r."order"
    `);
  }

  /** Agrupa la cohorte en ligas y devuelve cada grupo ordenado por puntos. */
  private buildGroups(cohort: CohortRow[], weekKey: string) {
    const tiers = new Map(cohort.map((c) => [c.userId, tierForRankOrder(c.rankOrder)]));
    const assignment = assignLeagueGroups(
      cohort.map((c) => ({ userId: c.userId, tier: tiers.get(c.userId)!.key })),
      weekKey
    );
    const groups = new Map<string, CohortRow[]>();
    for (const row of cohort) {
      const key = assignment.get(row.userId)!;
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    }
    for (const [key, rows] of groups) groups.set(key, rankByPoints(rows));
    return { groups, assignment, tiers };
  }

  async getMyLeague(userId: string, now: Date = new Date()): Promise<LeagueResponse> {
    const range = getWeekRange(now);
    const cohort = await this.loadCohort(range);
    const { groups, assignment, tiers } = this.buildGroups(cohort, range.weekKey);

    const groupKey = assignment.get(userId);
    const tier = tiers.get(userId) ?? LEAGUE_TIERS.BRONCE;
    const rows = groupKey ? (groups.get(groupKey) ?? []) : [];

    return {
      tier,
      weekStart: range.weekStart.toISOString(),
      weekEndsAt: range.end.toISOString(),
      podiumSize: PODIUM_SIZE,
      members: rows.map((r, index) => ({
        userId: r.userId,
        fullName: r.fullName,
        rankColor: r.rankColor,
        weeklyPoints: r.weeklyPoints,
        position: index + 1,
        isMe: r.userId === userId,
      })),
    };
  }

  /** Ranking semanal de equipos: coordinador + todos sus descendientes. */
  async getTeams(
    userId: string,
    now: Date = new Date()
  ): Promise<{ teams: TeamRow[]; myTeamLeaderId: string | null }> {
    const range = getWeekRange(now);

    const [rows, mine] = await Promise.all([
      this.prisma.$queryRaw<
        Array<{ leaderId: string; leaderName: string; members: number; weeklyPoints: number }>
      >(Prisma.sql`
        WITH team_members AS (
          SELECT c."id" AS "leaderId", c."id" AS "memberId"
          FROM "users" c
          WHERE c."role" = 'COORDINADOR' AND c."status" = 'ACTIVE'
          UNION
          SELECT h."ancestorId", h."descendantId"
          FROM "user_hierarchy_closure" h
          JOIN "users" c ON c."id" = h."ancestorId"
          WHERE c."role" = 'COORDINADOR' AND c."status" = 'ACTIVE'
        ),
        weekly AS (
          SELECT "userId", SUM("amount") AS pts
          FROM "points_transactions"
          WHERE "amount" > 0 AND "createdAt" >= ${range.start} AND "createdAt" < ${range.end}
          GROUP BY "userId"
        )
        SELECT tm."leaderId" AS "leaderId",
               l."fullName" AS "leaderName",
               COUNT(u."id")::int AS "members",
               COALESCE(SUM(w.pts), 0)::int AS "weeklyPoints"
        FROM team_members tm
        JOIN "users" l ON l."id" = tm."leaderId"
        JOIN "users" u ON u."id" = tm."memberId" AND u."status" = 'ACTIVE'
        LEFT JOIN weekly w ON w."userId" = tm."memberId"
        GROUP BY tm."leaderId", l."fullName"
      `),
      // Coordinador más cercano hacia arriba (o el propio usuario si lo es)
      this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT u."id"
        FROM "users" u
        LEFT JOIN "user_hierarchy_closure" h
          ON h."ancestorId" = u."id" AND h."descendantId" = ${userId}
        WHERE u."role" = 'COORDINADOR' AND (u."id" = ${userId} OR h."descendantId" IS NOT NULL)
        ORDER BY CASE WHEN u."id" = ${userId} THEN 0 ELSE COALESCE(h."depth", 999) END ASC
        LIMIT 1
      `),
    ]);

    const myTeamLeaderId = mine[0]?.id ?? null;

    const ranked = [...rows]
      .map((r) => ({
        ...r,
        avgPerMember: r.members > 0 ? Math.round((r.weeklyPoints / r.members) * 10) / 10 : 0,
      }))
      .sort((a, b) =>
        b.weeklyPoints !== a.weeklyPoints
          ? b.weeklyPoints - a.weeklyPoints
          : a.leaderId < b.leaderId
            ? -1
            : 1
      )
      .map((r, index) => ({ ...r, position: index + 1 }));

    const teams = ranked.slice(0, TEAMS_TOP);
    if (myTeamLeaderId && !teams.some((t) => t.leaderId === myTeamLeaderId)) {
      const mineRow = ranked.find((t) => t.leaderId === myTeamLeaderId);
      if (mineRow) teams.push(mineRow);
    }
    return { teams, myTeamLeaderId };
  }

  /** Cierre semanal: lunes 00:10 (Bogotá), premia la semana que acaba de terminar. */
  @Cron('10 0 * * 1', { name: 'close-league-week', timeZone: 'America/Bogota' })
  async closeWeekCron(): Promise<void> {
    try {
      const previous = getWeekRange(new Date(Date.now() - 24 * 3_600_000));
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });
      for (const campaign of campaigns) {
        try {
          const awarded = await this.closeWeek(campaign.id, previous);
          this.logger.log(`Liga ${previous.weekKey} (${campaign.id}): ${awarded} bonos otorgados`);
        } catch (error: any) {
          this.logger.error(`Cierre de liga falló (${campaign.id}): ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Cron de cierre de liga falló: ${error?.message}`);
    }
  }

  /**
   * Otorga el bonus del podio (30/20/10) de cada grupo de la semana dada.
   * Idempotente: no repite el bonus si ya existe una transacción LEAGUE_BONUS
   * del usuario con el mismo weekStart. Devuelve cuántos bonos nuevos otorgó.
   */
  async closeWeek(campaignId: string, range: WeekRange): Promise<number> {
    const cohort = await this.loadCohort(range);
    const { groups, tiers } = this.buildGroups(cohort, range.weekKey);

    let awarded = 0;
    for (const rows of groups.values()) {
      const podium = rows.filter((r) => r.weeklyPoints > 0).slice(0, PODIUM_SIZE);
      for (let i = 0; i < podium.length; i++) {
        const row = podium[i];
        const position = i + 1;
        try {
          const already = await this.prisma.pointsTransaction.findFirst({
            where: {
              userId: row.userId,
              type: 'LEAGUE_BONUS',
              metadata: { path: ['weekStart'], equals: range.weekKey },
            },
            select: { id: true },
          });
          if (already) continue;

          const tier = tiers.get(row.userId) ?? LEAGUE_TIERS.BRONCE;
          await this.pointsService.awardPoints(
            row.userId,
            PODIUM_BONUS[i],
            'LEAGUE_BONUS',
            `Podio de la liga ${tier.name}: puesto #${position}`,
            undefined,
            { weekStart: range.weekKey, tier: tier.key, position }
          );
          await this.feedService.publish(campaignId, row.userId, 'LEAGUE_PODIUM', {
            tier: tier.name,
            tierKey: tier.key,
            position,
          });
          awarded++;
        } catch (error: any) {
          this.logger.error(`Bonus de liga falló para ${row.userId}: ${error?.message}`);
        }
      }
    }
    return awarded;
  }
}
