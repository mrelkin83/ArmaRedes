import { pickDailyMissions } from './mission-selection';

const bank = Array.from({ length: 8 }, (_, i) => ({ code: `M${i}` }));

describe('pickDailyMissions', () => {
  it('es determinista para la misma entrada', () => {
    const a = pickDailyMissions('user-1', '2026-03-10', bank);
    const b = pickDailyMissions('user-1', '2026-03-10', [...bank].reverse());
    expect(a.map((m) => m.code)).toEqual(b.map((m) => m.code));
  });

  it('devuelve 3 misiones distintas', () => {
    const picked = pickDailyMissions('user-1', '2026-03-10', bank);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((m) => m.code)).size).toBe(3);
  });

  it('devuelve todas si hay menos de 3', () => {
    expect(pickDailyMissions('u', '2026-03-10', bank.slice(0, 2))).toHaveLength(2);
  });

  it('varía entre días o usuarios', () => {
    const keys = new Set<string>();
    for (let day = 1; day <= 10; day++) {
      keys.add(
        pickDailyMissions('user-1', `2026-03-${String(day).padStart(2, '0')}`, bank)
          .map((m) => m.code)
          .join(',')
      );
    }
    expect(keys.size).toBeGreaterThan(1);
  });
});
