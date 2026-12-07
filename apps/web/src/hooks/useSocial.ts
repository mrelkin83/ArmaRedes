'use client';

import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { socialApi } from '@/lib/api';

export type FeedScope = 'network' | 'campaign';
export type ReactionType = 'CLAP' | 'FIRE' | 'STRONG' | 'HEART';
export type FeedItemType =
  | 'RANK_UP'
  | 'BADGE_EARNED'
  | 'MISSION_COMPLETED'
  | 'STREAK_MILESTONE'
  | 'LEAGUE_PODIUM'
  | 'NEW_MEMBER'
  | 'ANNOUNCEMENT';

export type ReactionCounts = Record<ReactionType, number>;

export interface FeedItem {
  id: string;
  type: FeedItemType;
  payload: Record<string, unknown>;
  createdAt: string;
  pinned: boolean;
  actor: { id: string; fullName: string; rankName: string | null; rankColor: string | null };
  reactions: ReactionCounts;
  myReactions: ReactionType[];
}

export interface FeedPage {
  items: FeedItem[];
  nextCursor: string | null;
}

export interface LeagueTier {
  key: 'BRONCE' | 'PLATA' | 'ORO' | 'DIAMANTE';
  name: string;
  color: string;
}

export interface LeagueMember {
  userId: string;
  fullName: string;
  rankColor: string | null;
  weeklyPoints: number;
  position: number;
  isMe: boolean;
}

export interface LeagueData {
  tier: LeagueTier;
  weekStart: string;
  weekEndsAt: string;
  members: LeagueMember[];
  podiumSize: number;
}

export interface TeamRow {
  leaderId: string;
  leaderName: string;
  members: number;
  weeklyPoints: number;
  avgPerMember: number;
  position: number;
}

export interface TeamsData {
  teams: TeamRow[];
  myTeamLeaderId: string | null;
}

export const REACTION_TYPES: ReactionType[] = ['CLAP', 'FIRE', 'STRONG', 'HEART'];

export const feedKey = (campaignId: string | undefined, scope: FeedScope) =>
  ['social', 'feed', campaignId, scope] as const;

export function useFeed(scope: FeedScope) {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useInfiniteQuery<FeedPage>({
    queryKey: feedKey(campaignId, scope),
    queryFn: ({ pageParam }) =>
      socialApi.getFeed(campaignId!, {
        scope,
        cursor: (pageParam as string | undefined) ?? undefined,
        limit: 20,
      }),
    initialPageParam: undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!campaignId,
  });
}

/** Alterna una reacción de forma optimista y revierte si el servidor falla. */
export function useToggleReaction(scope: FeedScope) {
  const queryClient = useQueryClient();
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  const key = feedKey(campaignId, scope);

  const patch = (
    data: InfiniteData<FeedPage> | undefined,
    feedItemId: string,
    fn: (item: FeedItem) => FeedItem
  ) =>
    data && {
      ...data,
      pages: data.pages.map((p) => ({
        ...p,
        items: p.items.map((i) => (i.id === feedItemId ? fn(i) : i)),
      })),
    };

  return useMutation({
    mutationFn: ({ feedItemId, type }: { feedItemId: string; type: ReactionType }) =>
      socialApi.toggleReaction(campaignId!, feedItemId, type) as Promise<{
        reactions: ReactionCounts;
        myReactions: ReactionType[];
      }>,
    onMutate: async ({ feedItemId, type }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<InfiniteData<FeedPage>>(key);
      queryClient.setQueryData<InfiniteData<FeedPage>>(key, (data) =>
        patch(data, feedItemId, (item) => {
          const active = item.myReactions.includes(type);
          return {
            ...item,
            myReactions: active
              ? item.myReactions.filter((t) => t !== type)
              : [...item.myReactions, type],
            reactions: {
              ...item.reactions,
              [type]: Math.max(0, item.reactions[type] + (active ? -1 : 1)),
            },
          };
        })
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
    },
    onSuccess: (result, { feedItemId }) => {
      queryClient.setQueryData<InfiniteData<FeedPage>>(key, (data) =>
        patch(data, feedItemId, (item) => ({
          ...item,
          reactions: result.reactions,
          myReactions: result.myReactions,
        }))
      );
    },
  });
}

export function useLeague() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery<LeagueData>({
    queryKey: ['social', 'league', campaignId],
    queryFn: () => socialApi.getMyLeague(campaignId!),
    enabled: !!campaignId,
    staleTime: 30_000,
  });
}

export function useTeams() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery<TeamsData>({
    queryKey: ['social', 'teams', campaignId],
    queryFn: () => socialApi.getTeams(campaignId!),
    enabled: !!campaignId,
    staleTime: 30_000,
  });
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient();
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useMutation({
    mutationFn: (body: { text: string; pinHours?: number }) =>
      socialApi.createAnnouncement(campaignId!, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['social', 'feed'] }),
  });
}

export function useDeleteFeedItem() {
  const queryClient = useQueryClient();
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useMutation({
    mutationFn: (feedItemId: string) => socialApi.deleteItem(campaignId!, feedItemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['social', 'feed'] }),
  });
}

/** Texto relativo en español ("hace 5 min"). */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'ahora';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
  return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}

export const TIER_MEDAL: Record<LeagueTier['key'], string> = {
  BRONCE: '🥉',
  PLATA: '🥈',
  ORO: '🥇',
  DIAMANTE: '💎',
};

/** Tiempo restante legible ("2d 5h", "3h 20min", "12 min"). */
export function formatRemaining(endIso: string, now: number = Date.now()): string {
  const ms = new Date(endIso).getTime() - now;
  if (ms <= 0) return 'cerrando…';
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}min`;
  return `${Math.max(1, minutes)} min`;
}
