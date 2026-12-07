'use client';

import { memo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Megaphone, Pin, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { FeedItem, REACTION_TYPES, ReactionType, timeAgo } from '@/hooks/useSocial';
import { useAuthStore } from '@/store/authStore';
import { ShareAchievementButton, ShareKind } from '@/components/share/ShareAchievementButton';
import { Avatar } from './Avatar';

const REACTION_EMOJI: Record<ReactionType, string> = {
  CLAP: '👏',
  FIRE: '🔥',
  STRONG: '💪',
  HEART: '❤️',
};
const REACTION_LABEL: Record<ReactionType, string> = {
  CLAP: 'Aplaudir',
  FIRE: 'Fuego',
  STRONG: 'Fuerza',
  HEART: 'Me encanta',
};

const MEDALS = ['🥇', '🥈', '🥉'];

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

/** Texto del hito según el tipo de publicación. */
function describe(item: FeedItem): { emoji: string; text: React.ReactNode } {
  const name = item.actor.fullName;
  const strong = (t: string) => <strong className="font-semibold">{t}</strong>;
  const p = item.payload;

  switch (item.type) {
    case 'RANK_UP':
      return {
        emoji: '🏅',
        text: (
          <>
            {strong(name)} subió a {strong(str(p.rankName, 'un nuevo rango'))}
          </>
        ),
      };
    case 'STREAK_MILESTONE':
      return {
        emoji: '🔥',
        text: (
          <>
            {strong(name)} lleva {strong(`${Number(p.days) || 0} días`)} de racha
          </>
        ),
      };
    case 'BADGE_EARNED':
      return {
        emoji: '🏆',
        text: (
          <>
            {strong(name)} ganó la insignia {strong(str(p.badgeName, 'nueva'))}
          </>
        ),
      };
    case 'MISSION_COMPLETED':
      return {
        emoji: '🎯',
        text: (
          <>
            {strong(name)} completó la misión semanal {strong(str(p.missionTitle))}
          </>
        ),
      };
    case 'LEAGUE_PODIUM': {
      const position = Number(p.position) || 1;
      return {
        emoji: MEDALS[position - 1] ?? '🏅',
        text: (
          <>
            {strong(name)} quedó {strong(`#${position}`)} en la liga {strong(str(p.tier))}
          </>
        ),
      };
    }
    case 'NEW_MEMBER':
      return {
        emoji: '🎉',
        text: <>Nuevo integrante en la red: {strong(str(p.memberName, name))}</>,
      };
    default:
      return { emoji: '📣', text: str(p.text) };
  }
}

interface SharePlan {
  kind: ShareKind;
  title: string;
  subtitle?: string;
  message: string;
}

/** Datos para compartir como tarjeta; null si el tipo no es un logro compartible. */
function sharePlan(item: FeedItem): SharePlan | null {
  const p = item.payload;
  switch (item.type) {
    case 'RANK_UP': {
      const title = str(p.rankName, 'un nuevo rango');
      return { kind: 'rank', title, message: `¡Subí a ${title} en ArmaRedes! 🏅` };
    }
    case 'BADGE_EARNED': {
      const title = str(p.badgeName, 'nueva');
      return { kind: 'badge', title, message: `¡Gané la insignia "${title}" en ArmaRedes! 🏆` };
    }
    case 'STREAK_MILESTONE': {
      const days = Number(p.days) || 0;
      return { kind: 'streak', title: `${days} días`, message: `¡Llevo ${days} días de racha en ArmaRedes! 🔥` };
    }
    case 'LEAGUE_PODIUM': {
      const position = Number(p.position) || 1;
      const tier = str(p.tier);
      return {
        kind: 'league',
        title: tier,
        subtitle: `Puesto #${position}`,
        message: `¡Quedé #${position} en la liga ${tier} de ArmaRedes! ${MEDALS[position - 1] ?? '🏅'}`,
      };
    }
    default:
      return null;
  }
}

function ReactionCount({ value }: { value: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-flex h-4 min-w-[0.75rem] items-center justify-center overflow-hidden tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={reduce ? false : { y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: -8, opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface FeedCardProps {
  item: FeedItem;
  canDelete: boolean;
  onReact: (feedItemId: string, type: ReactionType) => void;
  onDelete: (feedItemId: string) => void;
}

function FeedCardBase({ item, canDelete, onReact, onDelete }: FeedCardProps) {
  const isAnnouncement = item.type === 'ANNOUNCEMENT';
  const { emoji, text } = describe(item);
  const myId = useAuthStore((s) => s.user?.id);
  const plan = item.actor.id === myId ? sharePlan(item) : null;

  return (
    <Card
      className={cn(
        'p-4',
        isAnnouncement && 'border-primary/40 bg-primary/5',
        item.pinned && 'ring-1 ring-primary/30'
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={item.actor.fullName} color={item.actor.rankColor} />
        <div className="min-w-0 flex-1">
          {isAnnouncement && (
            <div className="mb-1 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">
                <Megaphone className="h-3 w-3" />
                Comando
              </span>
              {item.pinned && (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Pin className="h-3 w-3" />
                  Fijado
                </span>
              )}
            </div>
          )}

          {isAnnouncement ? (
            <p className="whitespace-pre-wrap break-words text-sm">{text}</p>
          ) : (
            <p className="text-sm">
              <span aria-hidden="true">{emoji} </span>
              {text}
            </p>
          )}

          <p className="mt-0.5 text-xs text-muted-foreground">
            {isAnnouncement ? `${item.actor.fullName} · ` : ''}
            {timeAgo(item.createdAt)}
          </p>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            aria-label="Eliminar publicación"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 pl-[3.25rem]">
        {REACTION_TYPES.map((type) => {
          const active = item.myReactions.includes(type);
          return (
            <button
              key={type}
              type="button"
              onClick={() => onReact(item.id, type)}
              aria-pressed={active}
              aria-label={`${REACTION_LABEL[type]} (${item.reactions[type]})`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors active:scale-95',
                active
                  ? 'border-primary/50 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:bg-accent'
              )}
            >
              <span aria-hidden="true">{REACTION_EMOJI[type]}</span>
              <ReactionCount value={item.reactions[type]} />
            </button>
          );
        })}
        {plan && (
          <ShareAchievementButton
            size="sm"
            className="ml-auto h-8 rounded-full px-3 text-xs"
            kind={plan.kind}
            title={plan.title}
            subtitle={plan.subtitle}
            color={item.actor.rankColor ?? undefined}
            message={plan.message}
          />
        )}
      </div>
    </Card>
  );
}

export const FeedCard = memo(FeedCardBase);
