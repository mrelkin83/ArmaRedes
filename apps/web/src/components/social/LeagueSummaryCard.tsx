'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TIER_MEDAL, formatRemaining, useLeague } from '@/hooks/useSocial';

/** Tarjeta compacta del dashboard: posición en la liga semanal. */
export function LeagueSummaryCard() {
  const { data, isLoading, isError } = useLeague();

  if (isLoading) return <Skeleton className="h-16 w-full rounded-xl" />;
  if (isError || !data) return null;

  const me = data.members.find((m) => m.isMe);

  return (
    <Link href="/ligas" className="block">
      <Card className="flex items-center gap-3 p-4 transition-colors hover:bg-accent/50">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl"
          style={{ backgroundColor: `${data.tier.color}26` }}
          aria-hidden="true"
        >
          {TIER_MEDAL[data.tier.key]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            Tu liga {data.tier.name}
            {me ? `: #${me.position} de ${data.members.length}` : ''}
          </p>
          <p className="text-xs text-muted-foreground">
            Cierra en {formatRemaining(data.weekEndsAt)}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      </Card>
    </Link>
  );
}
