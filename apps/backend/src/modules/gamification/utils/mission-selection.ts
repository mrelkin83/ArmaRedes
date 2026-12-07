import { createHash } from 'crypto';

/**
 * Selecciona de forma determinista `count` misiones diarias para un usuario y un día.
 * Misma entrada -> misma salida. Las misiones devueltas son distintas.
 */
export function pickDailyMissions<T extends { code: string }>(
  userId: string,
  dayKey: string,
  missions: T[],
  count = 3
): T[] {
  return missions
    .map((mission) => ({
      mission,
      score: createHash('sha256').update(`${userId}|${dayKey}|${mission.code}`).digest('hex'),
    }))
    .sort((a, b) => (a.score < b.score ? -1 : a.score > b.score ? 1 : 0))
    .slice(0, count)
    .map((entry) => entry.mission);
}
