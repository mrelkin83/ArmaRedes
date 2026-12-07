import { diffInDays } from './bogota-time';

export interface ComputeStreakInput {
  current: number;
  lastStreakDate: Date | null;
  freezes: number;
  /** Día actual (Bogotá) a medianoche UTC */
  today: Date;
}

export interface ComputeStreakResult {
  current: number;
  freezes: number;
  usedFreeze: boolean;
  changed: boolean;
}

/**
 * Calcula la nueva racha tras registrar actividad hoy (función pura).
 * - Mismo día: sin cambio.
 * - Día siguiente: +1.
 * - Hueco de exactamente 1 día sin actividad y con congelador: +1 consumiendo un congelador.
 * - Cualquier otro hueco (o primer día): la racha vuelve a 1.
 */
export function computeStreak(input: ComputeStreakInput): ComputeStreakResult {
  const { current, lastStreakDate, freezes, today } = input;

  if (!lastStreakDate) {
    return { current: 1, freezes, usedFreeze: false, changed: true };
  }

  const gap = diffInDays(lastStreakDate, today);

  if (gap <= 0) {
    return { current, freezes, usedFreeze: false, changed: false };
  }

  if (gap === 1) {
    return { current: current + 1, freezes, usedFreeze: false, changed: true };
  }

  // gap === 2 significa exactamente 1 día sin actividad
  if (gap === 2 && freezes > 0) {
    return { current: current + 1, freezes: freezes - 1, usedFreeze: true, changed: true };
  }

  return { current: 1, freezes, usedFreeze: false, changed: true };
}
