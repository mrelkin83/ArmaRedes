'use client';

import { QueryClient, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { gamificationApi } from '@/lib/api';

export interface RankInfo {
  id: string;
  name: string;
  color: string;
  minPoints: number;
}

export interface ProgressData {
  points: number;
  rank: RankInfo | null;
  nextRank: RankInfo | null;
  pointsToNext: number;
  progressPct: number;
  streak: {
    current: number;
    longest: number;
    freezes: number;
    activeToday: boolean;
  };
}

export interface Mission {
  id: string;
  code: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardPoints: number;
  completed: boolean;
}

export interface MissionsData {
  daily: Mission[];
  weekly: Mission[];
  resetsAt: { daily: string; weekly: string };
}

export function useProgress() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery<ProgressData>({
    queryKey: ['gamification', 'progress', campaignId],
    queryFn: () => gamificationApi.getProgress(campaignId!),
    enabled: !!campaignId,
  });
}

export function useMissions() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery<MissionsData>({
    queryKey: ['gamification', 'missions', campaignId],
    queryFn: () => gamificationApi.getMissions(campaignId!),
    enabled: !!campaignId,
  });
}

export function invalidateGamification(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['gamification', 'progress'] });
  queryClient.invalidateQueries({ queryKey: ['gamification', 'missions'] });
}
