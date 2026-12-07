'use client';

import Link from 'next/link';
import { AlertCircle, Plus, RefreshCw, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useMissions, useProgress } from '@/hooks/useGamification';
import { RankHero } from '@/components/engagement/RankHero';
import { StreakCard } from '@/components/engagement/StreakCard';
import { LeagueSummaryCard } from '@/components/social/LeagueSummaryCard';
import { MissionList } from '@/components/engagement/MissionList';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-52 w-full rounded-xl" />
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-3 p-8 text-center">
      <AlertCircle className="h-10 w-10 text-muted-foreground" />
      <div>
        <p className="font-semibold">No pudimos cargar tu progreso</p>
        <p className="text-sm text-muted-foreground">
          Revisa tu conexión e inténtalo de nuevo en un momento.
        </p>
      </div>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Reintentar
      </Button>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const progress = useProgress();
  const missions = useMissions();

  if (!user) {
    return <div>Cargando...</div>;
  }

  const firstName = user.fullName?.split(' ')[0] ?? '';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Hola, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sigue sumando acciones de campo y sube de rango.
        </p>
      </div>

      <Link
        href="/actividades?nueva=1"
        className={cn(buttonVariants({ size: 'lg' }), 'w-full sm:w-auto')}
      >
        <Plus className="h-5 w-5" />
        Registrar acción
      </Link>

      {progress.isLoading ? (
        <DashboardSkeleton />
      ) : progress.isError || !progress.data ? (
        <ErrorState
          onRetry={() => {
            progress.refetch();
            missions.refetch();
          }}
        />
      ) : (
        <>
          <RankHero progress={progress.data} />
          <StreakCard streak={progress.data.streak} />
          <LeagueSummaryCard />
        </>
      )}

      {missions.isLoading ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : missions.isError || !missions.data ? (
        !progress.isError && <ErrorState onRetry={() => missions.refetch()} />
      ) : (
        <>
          <MissionList
            title="Misiones de hoy"
            missions={missions.data.daily}
            emptyText="Hoy no hay misiones. ¡Vuelve mañana!"
          />
          <MissionList
            title="Misiones de la semana"
            missions={missions.data.weekly}
            emptyText="Esta semana no hay misiones."
          />
        </>
      )}
      <Link href="/invitar" className="block">
        <Card className="flex items-center gap-4 p-4 transition-colors hover:bg-accent">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserPlus className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Invita a tu gente</p>
            <p className="text-sm text-muted-foreground">
              Comparte tu enlace o QR y haz crecer tu red.
            </p>
          </div>
        </Card>
      </Link>
    </div>
  );
}
