'use client';

import { Medal, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { AnimatedNumber } from './AnimatedNumber';
import type { ProgressData } from '@/hooks/useGamification';

const FALLBACK_COLOR = '#2563eb';
const RING_R = 44;
const RING_C = 2 * Math.PI * RING_R;

export function RankHero({ progress }: { progress: ProgressData }) {
  const reduce = useReducedMotion();
  const color = progress.rank?.color || FALLBACK_COLOR;
  const pct = Math.min(100, Math.max(0, progress.progressPct ?? 0));
  const maxRank = !progress.nextRank;

  return (
    <Card className="overflow-hidden">
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}66)` }}
      />
      <div className="flex flex-col gap-5 p-4 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={RING_R}
                fill="none"
                strokeWidth="8"
                className="stroke-secondary"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={RING_R}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                stroke={color}
                strokeDasharray={RING_C}
                initial={reduce ? false : { strokeDashoffset: RING_C }}
                animate={{ strokeDashoffset: RING_C * (1 - pct / 100) }}
                transition={reduce ? { duration: 0 } : { duration: 1, ease: 'easeOut' }}
              />
            </svg>
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ color }}
            >
              <Medal className="h-9 w-9" />
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Tu rango
            </p>
            <h2 className="truncate text-2xl font-bold" style={{ color }}>
              {progress.rank?.name ?? 'Sin rango'}
            </h2>
            <p className="mt-1 flex items-baseline gap-1.5">
              <AnimatedNumber value={progress.points} className="text-3xl font-extrabold tabular-nums" />
              <span className="text-sm font-medium text-muted-foreground">pts</span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Progress value={maxRank ? 100 : pct} color={color} aria-label="Progreso al siguiente rango" />
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {maxRank ? (
              <>
                <Sparkles className="h-4 w-4" style={{ color }} />
                <span className="font-medium text-foreground">¡Rango máximo!</span>
              </>
            ) : (
              <span>
                Te faltan{' '}
                <span className="font-semibold text-foreground">
                  {progress.pointsToNext.toLocaleString('es-CO')} pts
                </span>{' '}
                para <span className="font-semibold text-foreground">{progress.nextRank?.name}</span>
              </span>
            )}
          </p>
        </div>
      </div>
    </Card>
  );
}
