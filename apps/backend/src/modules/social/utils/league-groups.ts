import { createHash } from 'crypto';

export const LEAGUE_GROUP_SIZE = 20;

export type LeagueTierKey = 'BRONCE' | 'PLATA' | 'ORO' | 'DIAMANTE';

export interface LeagueTier {
  key: LeagueTierKey;
  name: string;
  color: string;
}

export const LEAGUE_TIERS: Record<LeagueTierKey, LeagueTier> = {
  BRONCE: { key: 'BRONCE', name: 'Bronce', color: '#CD7F32' },
  PLATA: { key: 'PLATA', name: 'Plata', color: '#9CA3AF' },
  ORO: { key: 'ORO', name: 'Oro', color: '#EAB308' },
  DIAMANTE: { key: 'DIAMANTE', name: 'Diamante', color: '#38BDF8' },
};

/** Liga según el order del rango: 1-2 Bronce, 3-4 Plata, 5-6 Oro, 7+ Diamante. */
export function tierForRankOrder(order: number | null | undefined): LeagueTier {
  const o = order ?? 1;
  if (o >= 7) return LEAGUE_TIERS.DIAMANTE;
  if (o >= 5) return LEAGUE_TIERS.ORO;
  if (o >= 3) return LEAGUE_TIERS.PLATA;
  return LEAGUE_TIERS.BRONCE;
}

function hashKey(userId: string, weekKey: string): string {
  return createHash('sha1').update(`${userId}:${weekKey}`).digest('hex');
}

export interface LeagueCandidate {
  userId: string;
  tier: LeagueTierKey;
}

/**
 * Reparte a los usuarios en grupos de máx. LEAGUE_GROUP_SIZE dentro de su liga.
 * Determinista: el mismo conjunto de usuarios y semana da siempre los mismos grupos.
 * Devuelve userId -> clave de grupo (`BRONCE-0`, `BRONCE-1`...). Los grupos quedan
 * equilibrados (ceil(n/20) grupos por liga, repartidos por hash).
 */
export function assignLeagueGroups(
  candidates: LeagueCandidate[],
  weekKey: string
): Map<string, string> {
  const byTier = new Map<LeagueTierKey, string[]>();
  for (const c of candidates) {
    const list = byTier.get(c.tier) ?? [];
    list.push(c.userId);
    byTier.set(c.tier, list);
  }

  const result = new Map<string, string>();
  for (const [tier, ids] of byTier) {
    const sorted = ids
      .map((id) => ({ id, h: hashKey(id, weekKey) }))
      .sort((a, b) => (a.h < b.h ? -1 : a.h > b.h ? 1 : a.id < b.id ? -1 : 1));
    const groupCount = Math.max(1, Math.ceil(sorted.length / LEAGUE_GROUP_SIZE));
    sorted.forEach(({ id }, index) => {
      result.set(id, `${tier}-${index % groupCount}`);
    });
  }
  return result;
}
