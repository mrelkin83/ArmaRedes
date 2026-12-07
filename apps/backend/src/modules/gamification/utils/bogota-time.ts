/**
 * Utilidades de fecha en zona America/Bogota (UTC-5 fijo, sin horario de verano).
 * Los "días" se representan como Date a medianoche UTC del día calendario de Bogotá,
 * lo que es compatible con columnas @db.Date de Prisma.
 */

const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Día calendario (Bogotá) de un instante, como Date a medianoche UTC. */
export function getBogotaDay(now: Date = new Date()): Date {
  const shifted = new Date(now.getTime() - BOGOTA_OFFSET_MS);
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}

/** Clave YYYY-MM-DD de un día. */
export function toDayKey(day: Date): string {
  return day.toISOString().slice(0, 10);
}

/** Lunes (Bogotá) de la semana a la que pertenece el día dado. */
export function getBogotaWeekStart(day: Date): Date {
  const dow = day.getUTCDay(); // 0 = domingo
  const diff = (dow + 6) % 7; // días desde el lunes
  return new Date(day.getTime() - diff * DAY_MS);
}

/** Instante real (UTC) en que empieza un día calendario de Bogotá. */
export function bogotaDayStartInstant(day: Date): Date {
  return new Date(day.getTime() + BOGOTA_OFFSET_MS);
}

/** Diferencia en días enteros entre dos días (b - a). */
export function diffInDays(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getTime() + days * DAY_MS);
}
