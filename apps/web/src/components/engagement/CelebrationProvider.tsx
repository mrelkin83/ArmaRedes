'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Award, Medal, Target } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { acquireNotificationsSocket, releaseNotificationsSocket } from '@/lib/socket';
import { invalidateGamification } from '@/hooks/useGamification';
import { Button } from '@/components/ui/button';
import { ShareAchievementButton } from '@/components/share/ShareAchievementButton';

interface RankPayload {
  rank: { id: string; name: string; color: string; minPoints: number };
  previousRank?: { id: string; name: string } | null;
}
interface BadgePayload {
  badge: { id: string; code: string; name: string; description: string; icon?: string };
}

type Celebration =
  | { kind: 'rank'; key: string; name: string; color: string }
  | { kind: 'badge'; key: string; name: string; description: string; icon?: string };

async function fireConfetti(color?: string) {
  const confetti = (await import('canvas-confetti')).default;
  const colors = color ? [color, '#fbbf24', '#ffffff'] : undefined;
  confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors });
  setTimeout(() => confetti({ particleCount: 60, spread: 100, origin: { y: 0.5 }, colors }), 250);
}

export function CelebrationProvider() {
  const reduce = useReducedMotion();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [queue, setQueue] = useState<Celebration[]>([]);
  const current = queue[0];
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const enqueue = useCallback((c: Celebration) => setQueue((q) => [...q, c]), []);
  const dismiss = useCallback(() => setQueue((q) => q.slice(1)), []);

  // Suscripción a los eventos de gamificación (socket compartido)
  useEffect(() => {
    if (!accessToken) return;
    const socket = acquireNotificationsSocket();
    if (!socket) return;

    const refresh = () => invalidateGamification(queryClient);

    const onPoints = (d: { amount: number; total: number }) => {
      toast.success(`+${d.amount} pts`);
      refresh();
    };
    const onRankUp = (d: RankPayload) => {
      enqueue({ kind: 'rank', key: `rank-${d.rank.id}-${Date.now()}`, name: d.rank.name, color: d.rank.color });
      refresh();
    };
    const onBadge = (d: BadgePayload) => {
      enqueue({
        kind: 'badge',
        key: `badge-${d.badge.id}-${Date.now()}`,
        name: d.badge.name,
        description: d.badge.description,
        icon: d.badge.icon,
      });
      refresh();
    };
    const onMission = (d: { mission: { id: string; title: string }; bonus: number }) => {
      toast.success(`Misión cumplida: ${d.mission.title}`, {
        icon: <Target className="h-4 w-4" />,
        description: `+${d.bonus} pts de bono`,
      });
      refresh();
    };
    const onStreak = (d: { current: number; usedFreeze: boolean }) => {
      toast(`🔥 Racha de ${d.current} ${d.current === 1 ? 'día' : 'días'}`, {
        description: d.usedFreeze ? 'Usaste un comodín para mantenerla' : undefined,
      });
      refresh();
    };

    const onReferral = (d: { name: string }) => {
      toast.success(`🎉 Nuevo integrante en tu red: ${d.name}`);
      queryClient.invalidateQueries({ queryKey: ['referral-stats'] });
    };

    socket.on('referral:joined', onReferral);
    socket.on('gamification:points', onPoints);
    socket.on('gamification:rank-up', onRankUp);
    socket.on('gamification:badge', onBadge);
    socket.on('gamification:mission-complete', onMission);
    socket.on('gamification:streak', onStreak);

    return () => {
      socket.off('referral:joined', onReferral);
      socket.off('gamification:points', onPoints);
      socket.off('gamification:rank-up', onRankUp);
      socket.off('gamification:badge', onBadge);
      socket.off('gamification:mission-complete', onMission);
      socket.off('gamification:streak', onStreak);
      releaseNotificationsSocket();
    };
  }, [accessToken, queryClient, enqueue]);

  // Efectos al mostrar una celebración
  useEffect(() => {
    if (!current) return;
    if (typeof navigator !== 'undefined') navigator.vibrate?.([30, 50, 30]);
    if (!reduceRef.current) {
      void fireConfetti(current.kind === 'rank' ? current.color : undefined);
    }
  }, [current]);

  // Escape cierra la celebración actual
  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismiss();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current, dismiss]);

  const accent = current?.kind === 'rank' ? current.color || '#2563eb' : '#f59e0b';

  return (
    <AnimatePresence mode="wait">
      {current && (
        <motion.div
          key={current.key}
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebration-title"
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-background/95 p-6 text-center backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25 }}
        >
          <motion.div
            className="flex h-32 w-32 items-center justify-center rounded-full"
            style={{ backgroundColor: `${accent}22`, color: accent }}
            initial={reduce ? false : { scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 14 }}
          >
            {current.kind === 'rank' ? (
              <Medal className="h-16 w-16" />
            ) : current.icon && current.icon.length <= 4 ? (
              <span className="text-6xl" aria-hidden="true">
                {current.icon}
              </span>
            ) : (
              <Award className="h-16 w-16" />
            )}
          </motion.div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            {current.kind === 'rank' ? '¡Subiste de rango!' : '¡Nueva insignia!'}
          </p>
          <h2 id="celebration-title" className="mt-2 text-4xl font-extrabold" style={{ color: accent }}>
            {current.name}
          </h2>
          {current.kind === 'badge' && current.description && (
            <p className="mt-2 max-w-xs text-muted-foreground">{current.description}</p>
          )}

          <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
            <Button size="lg" onClick={dismiss} autoFocus>
              ¡Vamos!
            </Button>
            {current.kind === 'rank' ? (
              <ShareAchievementButton
                size="lg"
                kind="rank"
                title={current.name}
                color={current.color}
                message={`¡Subí a ${current.name} en ArmaRedes! 🏅`}
              />
            ) : (
              <ShareAchievementButton
                size="lg"
                kind="badge"
                title={current.name}
                subtitle={current.description}
                message={`¡Gané la insignia "${current.name}" en ArmaRedes! 🏆`}
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
