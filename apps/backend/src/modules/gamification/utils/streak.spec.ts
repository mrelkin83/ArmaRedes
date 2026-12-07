import { computeStreak } from './streak';
import { getBogotaDay, getBogotaWeekStart } from './bogota-time';

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe('computeStreak', () => {
  it('primer día: la racha empieza en 1', () => {
    const r = computeStreak({
      current: 0,
      lastStreakDate: null,
      freezes: 1,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 1, freezes: 1, usedFreeze: false, changed: true });
  });

  it('mismo día: sin cambio', () => {
    const r = computeStreak({
      current: 4,
      lastStreakDate: d('2026-03-10'),
      freezes: 1,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 4, freezes: 1, usedFreeze: false, changed: false });
  });

  it('día consecutivo: suma 1', () => {
    const r = computeStreak({
      current: 4,
      lastStreakDate: d('2026-03-09'),
      freezes: 1,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 5, freezes: 1, usedFreeze: false, changed: true });
  });

  it('hueco de 1 día con congelador: suma 1 y lo consume', () => {
    const r = computeStreak({
      current: 4,
      lastStreakDate: d('2026-03-08'),
      freezes: 1,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 5, freezes: 0, usedFreeze: true, changed: true });
  });

  it('hueco de 1 día sin congelador: reinicia a 1', () => {
    const r = computeStreak({
      current: 4,
      lastStreakDate: d('2026-03-08'),
      freezes: 0,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 1, freezes: 0, usedFreeze: false, changed: true });
  });

  it('hueco mayor a 1 día: reinicia a 1 aunque haya congelador', () => {
    const r = computeStreak({
      current: 9,
      lastStreakDate: d('2026-03-05'),
      freezes: 1,
      today: d('2026-03-10'),
    });
    expect(r).toEqual({ current: 1, freezes: 1, usedFreeze: false, changed: true });
  });
});

describe('bogota-time', () => {
  it('el día de Bogotá retrocede si en UTC ya es el día siguiente de madrugada', () => {
    // 2026-03-10 03:00 UTC = 2026-03-09 22:00 Bogotá
    expect(getBogotaDay(new Date('2026-03-10T03:00:00.000Z'))).toEqual(d('2026-03-09'));
    expect(getBogotaDay(new Date('2026-03-10T05:00:00.000Z'))).toEqual(d('2026-03-10'));
  });

  it('la semana inicia el lunes', () => {
    // 2026-03-11 es miércoles
    expect(getBogotaWeekStart(d('2026-03-11'))).toEqual(d('2026-03-09'));
    expect(getBogotaWeekStart(d('2026-03-15'))).toEqual(d('2026-03-09'));
    expect(getBogotaWeekStart(d('2026-03-09'))).toEqual(d('2026-03-09'));
  });
});
