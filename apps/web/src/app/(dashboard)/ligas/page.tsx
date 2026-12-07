'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, Timer } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { Avatar } from '@/components/social/Avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ShareAchievementButton } from '@/components/share/ShareAchievementButton';
import { TIER_MEDAL, formatRemaining, useLeague, useTeams } from '@/hooks/useSocial';

const PODIUM_PRIZE = [30, 20, 10];
const PODIUM_MEDAL = ['🥇', '🥈', '🥉'];

type Tab = 'league' | 'teams';

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function ErrorCard({ onRetry }: { onRetry: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-3 p-8 text-center">
      <AlertCircle className="h-10 w-10 text-muted-foreground" />
      <p className="font-semibold">No pudimos cargar el ranking</p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Reintentar
      </Button>
    </Card>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-24 w-full rounded-xl" />
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

function MyLeague() {
  const { data, isLoading, isError, refetch } = useLeague();
  const now = useNow();
  const reduce = useReducedMotion();
  const meRef = useRef<HTMLLIElement>(null);
  const scrolled = useRef(false);

  useEffect(() => {
    if (!data || scrolled.current || !meRef.current) return;
    scrolled.current = true;
    meRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }, [data, reduce]);

  if (isLoading) return <ListSkeleton />;
  if (isError || !data) return <ErrorCard onRetry={() => refetch()} />;

  const podiumMe = data.members.find((m) => m.isMe && m.position <= data.podiumSize);

  return (
    <div className="space-y-4">
      <Card
        className="flex items-center gap-4 p-4 sm:p-6"
        style={{ borderColor: `${data.tier.color}80`, backgroundColor: `${data.tier.color}14` }}
      >
        <span className="text-5xl" aria-hidden="true">
          {TIER_MEDAL[data.tier.key]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">Tu liga esta semana</p>
          <p className="text-2xl font-bold" style={{ color: data.tier.color }}>
            {data.tier.name}
          </p>
        </div>
        <div className="flex flex-col items-end text-right">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Timer className="h-3.5 w-3.5" />
            Cierra en
          </span>
          <span className="text-lg font-bold tabular-nums">
            {formatRemaining(data.weekEndsAt, now)}
          </span>
        </div>
      </Card>

      {podiumMe && (
        <Card className="flex flex-col items-center gap-3 p-4 text-center">
          <p className="text-sm font-medium">
            {PODIUM_MEDAL[podiumMe.position - 1]} ¡Estás en el podio de {data.tier.name}! Cuéntaselo a tu gente.
          </p>
          <ShareAchievementButton
            variant="default"
            kind="league"
            title={data.tier.name}
            subtitle={`Puesto #${podiumMe.position}`}
            color={data.tier.color}
            message={`¡Voy #${podiumMe.position} en la liga ${data.tier.name} de ArmaRedes! ${PODIUM_MEDAL[podiumMe.position - 1]}`}
          />
        </Card>
      )}

      {data.members.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Aún no estás en una liga. Registra una acción para entrar. 🚀
        </Card>
      ) : (
        <ol className="space-y-2">
          {data.members.map((m) => {
            const inPodium = m.position <= data.podiumSize;
            return (
              <li
                key={m.userId}
                ref={m.isMe ? meRef : undefined}
                aria-current={m.isMe ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl border px-3 py-2.5',
                  inPodium ? 'border-amber-500/40 bg-amber-500/10' : 'bg-card',
                  m.isMe && 'ring-2 ring-primary'
                )}
              >
                <span className="w-7 shrink-0 text-center text-sm font-bold tabular-nums">
                  {inPodium ? PODIUM_MEDAL[m.position - 1] : m.position}
                </span>
                <Avatar name={m.fullName} color={m.rankColor} className="h-9 w-9 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {m.fullName}
                    {m.isMe && <span className="text-primary"> (tú)</span>}
                  </p>
                  {inPodium && (
                    <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      Premio: +{PODIUM_PRIZE[m.position - 1]} pts
                    </p>
                  )}
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  {m.weeklyPoints.toLocaleString('es-CO')}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">pts</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-center text-xs text-muted-foreground">
        El podio de cada liga gana puntos extra cuando cierra la semana.
      </p>
    </div>
  );
}

function Teams() {
  const { data, isLoading, isError, refetch } = useTeams();

  if (isLoading) return <ListSkeleton />;
  if (isError || !data) return <ErrorCard onRetry={() => refetch()} />;
  if (data.teams.length === 0) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Todavía no hay equipos con actividad esta semana.
      </Card>
    );
  }

  const max = Math.max(1, ...data.teams.map((t) => t.weeklyPoints));

  return (
    <ol className="space-y-2">
      {data.teams.map((t) => {
        const mine = t.leaderId === data.myTeamLeaderId;
        return (
          <li
            key={t.leaderId}
            aria-current={mine ? 'true' : undefined}
            className={cn('rounded-xl border bg-card px-3 py-3', mine && 'ring-2 ring-primary')}
          >
            <div className="flex items-center gap-3">
              <span className="w-7 shrink-0 text-center text-sm font-bold tabular-nums">
                {t.position <= 3 ? PODIUM_MEDAL[t.position - 1] : t.position}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  Equipo de {t.leaderName}
                  {mine && <span className="text-primary"> (tu equipo)</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.members} {t.members === 1 ? 'integrante' : 'integrantes'} · promedio{' '}
                  {t.avgPerMember.toLocaleString('es-CO')} pts
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {t.weeklyPoints.toLocaleString('es-CO')}
                <span className="ml-1 text-xs font-normal text-muted-foreground">pts</span>
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none"
                style={{ width: `${Math.round((t.weeklyPoints / max) * 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function LigasPage() {
  const [tab, setTab] = useState<Tab>('league');

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Ligas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Compite cada semana con activistas de tu nivel. Se reinicia los lunes.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Tipo de ranking"
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {(
          [
            ['league', 'Mi liga'],
            ['teams', 'Equipos'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              tab === key
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'league' ? <MyLeague /> : <Teams />}
    </div>
  );
}
