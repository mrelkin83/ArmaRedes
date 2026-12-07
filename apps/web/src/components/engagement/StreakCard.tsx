'use client';

import { Flame, Snowflake } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ProgressData } from '@/hooks/useGamification';

export function StreakCard({ streak }: { streak: ProgressData['streak'] }) {
  const reduce = useReducedMotion();
  const alive = streak.current > 0;
  const atRisk = alive && !streak.activeToday;

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <motion.div
          className={cn(
            'flex h-14 w-14 shrink-0 items-center justify-center rounded-full',
            streak.activeToday
              ? 'bg-orange-500/15 text-orange-500'
              : 'bg-muted text-muted-foreground',
          )}
          animate={reduce || !streak.activeToday ? undefined : { scale: [1, 1.1, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Flame className="h-8 w-8" />
        </motion.div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-muted-foreground">Racha</p>
          <p className="text-2xl font-bold">
            {streak.current} {streak.current === 1 ? 'día' : 'días'}
          </p>
          <p className="text-xs text-muted-foreground">Mejor racha: {streak.longest}</p>
        </div>

        <div
          className="flex shrink-0 flex-col items-center rounded-lg bg-sky-500/10 px-3 py-2 text-sky-600 dark:text-sky-400"
          title="Comodines de racha"
        >
          <Snowflake className="h-5 w-5" />
          <span className="text-sm font-bold">{streak.freezes}</span>
          <span className="text-[10px] uppercase tracking-wide">
            {streak.freezes === 1 ? 'comodín' : 'comodines'}
          </span>
        </div>
      </div>

      {!streak.activeToday && (
        <p
          className={cn(
            'mt-4 rounded-lg px-3 py-2 text-sm',
            atRisk
              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
              : 'bg-muted text-muted-foreground',
          )}
        >
          Registra una acción hoy para {alive ? 'mantener' : 'empezar'} tu racha
        </p>
      )}
    </Card>
  );
}
