import { assignLeagueGroups, LEAGUE_GROUP_SIZE, tierForRankOrder } from './utils/league-groups';
import { FeedService } from './feed.service';
import { getWeekRange, LeaguesService } from './leagues.service';

describe('Ligas: agrupación', () => {
  const candidates = Array.from({ length: 95 }, (_, i) => ({
    userId: `user-${i}`,
    tier: i % 4 === 0 ? ('ORO' as const) : ('BRONCE' as const),
  }));

  it('mapea order de rango a liga', () => {
    expect(tierForRankOrder(1).key).toBe('BRONCE');
    expect(tierForRankOrder(2).key).toBe('BRONCE');
    expect(tierForRankOrder(3).key).toBe('PLATA');
    expect(tierForRankOrder(5).key).toBe('ORO');
    expect(tierForRankOrder(8).key).toBe('DIAMANTE');
  });

  it('es determinista y los grupos no superan 20', () => {
    const a = assignLeagueGroups(candidates, '2026-12-07');
    const b = assignLeagueGroups([...candidates].reverse(), '2026-12-07');
    expect([...a.entries()].sort()).toEqual([...b.entries()].sort());

    const sizes = new Map<string, number>();
    for (const g of a.values()) sizes.set(g, (sizes.get(g) ?? 0) + 1);
    for (const size of sizes.values()) expect(size).toBeLessThanOrEqual(LEAGUE_GROUP_SIZE);
    expect(a.size).toBe(candidates.length);
  });

  it('cambia el reparto entre semanas', () => {
    const a = assignLeagueGroups(candidates, '2026-12-07');
    const b = assignLeagueGroups(candidates, '2026-12-14');
    expect([...a.entries()]).not.toEqual([...b.entries()]);
  });
});

describe('FeedService', () => {
  const build = () => {
    const prisma: any = {
      feedItem: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
      },
      feedReaction: {
        findUnique: jest.fn(),
        create: jest.fn().mockResolvedValue({}),
        deleteMany: jest.fn().mockResolvedValue({}),
        groupBy: jest.fn().mockResolvedValue([]),
        findMany: jest.fn().mockResolvedValue([]),
      },
      user: { findUnique: jest.fn().mockResolvedValue({ fullName: 'Ana' }) },
    };
    const gateway = { emitToUser: jest.fn(), emitToCampaign: jest.fn() };
    const service = new FeedService(prisma, gateway as any);
    return { service, prisma, gateway };
  };

  it('toggle crea la reacción y avisa al autor', async () => {
    const { service, prisma, gateway } = build();
    prisma.feedItem.findUnique.mockResolvedValue({ id: 'f1', actorId: 'autor', campaignId: 'c1' });
    prisma.feedReaction.findUnique.mockResolvedValue(null);

    await service.toggleReaction('yo', 'c1', 'f1', 'CLAP');

    expect(prisma.feedReaction.create).toHaveBeenCalledWith({
      data: { feedItemId: 'f1', userId: 'yo', type: 'CLAP' },
    });
    expect(gateway.emitToUser).toHaveBeenCalledWith('autor', 'feed:reaction', {
      feedItemId: 'f1',
      type: 'CLAP',
      byName: 'Ana',
    });
  });

  it('toggle borra la reacción existente sin notificar', async () => {
    const { service, prisma, gateway } = build();
    prisma.feedItem.findUnique.mockResolvedValue({ id: 'f1', actorId: 'autor', campaignId: 'c1' });
    prisma.feedReaction.findUnique.mockResolvedValue({ id: 'r1' });

    await service.toggleReaction('yo', 'c1', 'f1', 'FIRE');

    expect(prisma.feedReaction.deleteMany).toHaveBeenCalled();
    expect(prisma.feedReaction.create).not.toHaveBeenCalled();
    expect(gateway.emitToUser).not.toHaveBeenCalled();
  });

  it('no notifica al reaccionar a un logro propio', async () => {
    const { service, prisma, gateway } = build();
    prisma.feedItem.findUnique.mockResolvedValue({ id: 'f1', actorId: 'yo', campaignId: 'c1' });
    prisma.feedReaction.findUnique.mockResolvedValue(null);
    await service.toggleReaction('yo', 'c1', 'f1', 'HEART');
    expect(gateway.emitToUser).not.toHaveBeenCalled();
  });

  it('scope=network filtra por closure; campaign no filtra por actor', async () => {
    const { service, prisma } = build();
    await service.list('yo', 'c1', 'network');
    const networkWhere = JSON.stringify(prisma.feedItem.findMany.mock.calls[1][0].where);
    expect(networkWhere).toContain('descendantClosures');
    expect(networkWhere).toContain('ancestorClosures');
    expect(networkWhere).toContain('ANNOUNCEMENT');

    prisma.feedItem.findMany.mockClear();
    await service.list('yo', 'c1', 'campaign');
    const campaignWhere = JSON.stringify(prisma.feedItem.findMany.mock.calls[1][0].where);
    expect(campaignWhere).not.toContain('Closures');
  });
});

describe('LeaguesService.closeWeek', () => {
  it('es idempotente: no repite el bonus de una semana ya premiada', async () => {
    const range = getWeekRange(new Date('2026-12-02T15:00:00Z'));
    const cohort = [
      { userId: 'a', fullName: 'A', rankColor: null, rankOrder: 1, weeklyPoints: 50 },
      { userId: 'b', fullName: 'B', rankColor: null, rankOrder: 1, weeklyPoints: 30 },
      { userId: 'c', fullName: 'C', rankColor: null, rankOrder: 1, weeklyPoints: 0 },
    ];
    const paid = new Set<string>();
    const prisma: any = {
      $queryRaw: jest.fn().mockResolvedValue(cohort),
      pointsTransaction: {
        findFirst: jest.fn(({ where }: any) =>
          Promise.resolve(paid.has(where.userId) ? { id: 'x' } : null)
        ),
      },
    };
    const points = {
      awardPoints: jest.fn((userId: string) => {
        paid.add(userId);
        return Promise.resolve({});
      }),
    };
    const feed = { publish: jest.fn().mockResolvedValue({ id: 'f' }) };
    const service = new LeaguesService(prisma, points as any, feed as any);

    expect(range.weekKey).toBe('2026-11-30');
    expect(await service.closeWeek('c1', range)).toBe(2);
    expect(points.awardPoints).toHaveBeenCalledWith(
      'a',
      30,
      'LEAGUE_BONUS',
      expect.any(String),
      undefined,
      expect.objectContaining({ weekStart: '2026-11-30', position: 1 })
    );
    expect(points.awardPoints).toHaveBeenCalledWith(
      'b',
      20,
      'LEAGUE_BONUS',
      expect.any(String),
      undefined,
      expect.anything()
    );

    // Segunda ejecución: nada nuevo
    expect(await service.closeWeek('c1', range)).toBe(0);
    expect(points.awardPoints).toHaveBeenCalledTimes(2);
    expect(feed.publish).toHaveBeenCalledTimes(2);
  });
});
