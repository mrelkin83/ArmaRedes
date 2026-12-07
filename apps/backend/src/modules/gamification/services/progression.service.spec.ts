import { ProgressionService } from './progression.service';

describe('ProgressionService', () => {
  const userId = 'user-1';
  const rank = (id: string, order: number) => ({
    id,
    name: `Rango ${order}`,
    color: '#fff',
    minPoints: order * 100,
    order,
  });

  const build = (rankResult: any) => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          points: 120,
          currentStreak: 0,
          longestStreak: 0,
          lastStreakDate: null,
          streakFreezes: 1,
        }),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const gateway = { emitToUser: jest.fn() };
    const feed = { publish: jest.fn().mockResolvedValue({ id: 'f1' }) };
    const ranks = { updateUserRank: jest.fn().mockResolvedValue(rankResult) };
    const badges = { checkAndAwardBadges: jest.fn().mockResolvedValue([]) };
    const missions = { recordActivity: jest.fn().mockResolvedValue([]) };
    const service = new ProgressionService(
      prisma as any,
      ranks as any,
      badges as any,
      missions as any,
      gateway as any,
      feed as any
    );
    return { service, gateway, ranks, badges, missions, feed };
  };

  it('publica RANK_UP en el feed y una misión semanal, pero no la diaria', async () => {
    const { service, feed, missions } = build({
      rankChanged: true,
      previousRank: rank('r1', 1),
      newRank: rank('r2', 2),
      isPromotion: true,
    });
    missions.recordActivity.mockResolvedValue([
      { mission: { id: 'm1', title: 'Semanal' }, bonus: 50, period: 'WEEKLY' },
      { mission: { id: 'm2', title: 'Diaria' }, bonus: 10, period: 'DAILY' },
    ]);

    await service.onPointsAwarded(userId, 'camp-1', { amount: 20 });

    expect(feed.publish).toHaveBeenCalledWith('camp-1', userId, 'RANK_UP', {
      rankName: 'Rango 2',
      rankColor: '#fff',
    });
    expect(feed.publish).toHaveBeenCalledWith('camp-1', userId, 'MISSION_COMPLETED', {
      missionTitle: 'Semanal',
    });
    expect(feed.publish).not.toHaveBeenCalledWith('camp-1', userId, 'MISSION_COMPLETED', {
      missionTitle: 'Diaria',
    });
  });

  it('emite rank-up cuando cambia el rango', async () => {
    const { service, gateway } = build({
      rankChanged: true,
      previousRank: rank('r1', 1),
      newRank: rank('r2', 2),
      isPromotion: true,
    });

    await service.onPointsAwarded(userId, 'camp-1', { amount: 20, activityTypeCode: 'DOOR_KNOCK' });

    expect(gateway.emitToUser).toHaveBeenCalledWith(
      userId,
      'gamification:rank-up',
      expect.objectContaining({
        rank: { id: 'r2', name: 'Rango 2', color: '#fff', minPoints: 200 },
        previousRank: expect.objectContaining({ id: 'r1' }),
      })
    );
    expect(gateway.emitToUser).toHaveBeenCalledWith(userId, 'gamification:points', {
      amount: 20,
      total: 120,
    });
    expect(gateway.emitToUser).toHaveBeenCalledWith(userId, 'gamification:streak', {
      current: 1,
      usedFreeze: false,
    });
  });

  it('no emite rank-up si el rango no cambió', async () => {
    const { service, gateway } = build({ rankChanged: false, currentRank: rank('r1', 1) });

    await service.onPointsAwarded(userId, 'camp-1', { amount: 5 });

    const events = gateway.emitToUser.mock.calls.map((c) => c[1]);
    expect(events).not.toContain('gamification:rank-up');
  });

  it('un error en un paso no rompe los demás ni lanza', async () => {
    const { service, ranks, badges, missions } = build({ rankChanged: false, currentRank: {} });
    missions.recordActivity.mockRejectedValue(new Error('boom'));
    ranks.updateUserRank.mockRejectedValue(new Error('boom'));

    await expect(service.onPointsAwarded(userId, null, { amount: 5 })).resolves.toBeUndefined();
    expect(badges.checkAndAwardBadges).toHaveBeenCalled();
  });
});
