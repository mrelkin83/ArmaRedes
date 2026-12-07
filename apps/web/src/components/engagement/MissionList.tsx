'use client';

import { Check, Gift } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Mission } from '@/hooks/useGamification';

interface MissionListProps {
  title: string;
  missions: Mission[];
  emptyText?: string;
}

export function MissionList({ title, missions, emptyText = 'No hay misiones por ahora.' }: MissionListProps) {
  const done = missions.filter((m) => m.completed).length;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{title}</CardTitle>
        {missions.length > 0 && (
          <Badge variant={done === missions.length ? 'success' : 'secondary'}>
            {done}/{missions.length}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {missions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <ul className="space-y-4">
            {missions.map((m) => {
              const pct = m.target > 0 ? Math.min(100, (m.progress / m.target) * 100) : 0;
              return (
                <li key={m.id} className="flex items-start gap-3">
                  <div
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                      m.completed
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-input text-transparent',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          'text-sm font-medium',
                          m.completed && 'text-muted-foreground line-through',
                        )}
                      >
                        {m.title}
                      </p>
                      <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <Gift className="h-3.5 w-3.5" />+{m.rewardPoints} pts
                      </span>
                    </div>
                    {m.description && (
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <Progress
                        value={pct}
                        className="h-2"
                        indicatorClassName={m.completed ? 'bg-emerald-500' : undefined}
                        aria-label={`Progreso de ${m.title}`}
                      />
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {Math.min(m.progress, m.target)}/{m.target}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
