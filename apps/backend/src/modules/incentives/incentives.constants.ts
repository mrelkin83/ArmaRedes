import { ROLES } from '@/shared/constants/permissions';
import { getBogotaDay, bogotaDayStartInstant, addDays } from '../gamification/utils/bogota-time';

/** Roles que administran el módulo (configuración, catálogo, ajustes). */
export const ADMIN_ROLES: string[] = [ROLES.CAMPAIGN_ADMIN, ROLES.SUPER_ADMIN];

/** Roles que pueden aprobar, rechazar y entregar canjes. */
export const REVIEWER_ROLES: string[] = [
  ROLES.CAMPAIGN_ADMIN,
  ROLES.COMANDO_CENTRAL,
  ROLES.SUPER_ADMIN,
];

export const FORBIDDEN_PAID_MESSAGE =
  'Este tipo de actividad no puede generar incentivos: los tipos de reclutamiento (RECRUIT_) ' +
  'y los de voto o compromiso de voto (VOTE) están prohibidos porque entregar bienes a cambio de ' +
  'votos, apoyo político o por reclutar personas constituye corrupción al sufragante (art. 390 del ' +
  'Código Penal). Los incentivos solo pagan trabajo de campo verificado.';

/**
 * Regla dura: un tipo de actividad nunca puede ser pagable si su código empieza
 * por RECRUIT_ o contiene VOTE.
 */
export function isForbiddenPaidCode(code: string): boolean {
  const upper = (code ?? '').toUpperCase();
  return upper.startsWith('RECRUIT_') || upper.includes('VOTE');
}

/** Rango [inicio, fin) del mes calendario en Bogotá que contiene `now`. */
export function bogotaMonthRange(now: Date = new Date()): { start: Date; end: Date } {
  const day = getBogotaDay(now);
  const y = day.getUTCFullYear();
  const m = day.getUTCMonth();
  const firstDay = new Date(Date.UTC(y, m, 1));
  const nextFirstDay = new Date(Date.UTC(y, m + 1, 1));
  return {
    start: bogotaDayStartInstant(firstDay),
    end: bogotaDayStartInstant(nextFirstDay),
  };
}

/** Rango [from, to) a partir de fechas opcionales; YYYY-MM-DD se interpreta en hora de Bogotá. */
export function parseDateRange(from?: string, to?: string): { gte?: Date; lt?: Date } | undefined {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
  const range: { gte?: Date; lt?: Date } = {};
  if (from) {
    const d = dateOnly.test(from)
      ? bogotaDayStartInstant(new Date(`${from}T00:00:00.000Z`))
      : new Date(from);
    if (!Number.isNaN(d.getTime())) range.gte = d;
  }
  if (to) {
    if (dateOnly.test(to)) {
      range.lt = bogotaDayStartInstant(addDays(new Date(`${to}T00:00:00.000Z`), 1));
    } else {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) range.lt = d;
    }
  }
  return range.gte || range.lt ? range : undefined;
}
