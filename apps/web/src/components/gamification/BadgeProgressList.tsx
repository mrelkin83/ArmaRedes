'use client';

import { BadgeProgress } from '@/types/gamification';
import { TrendingUp } from 'lucide-react';

interface BadgeProgressListProps {
  badgeProgress: BadgeProgress[];
  isLoading: boolean;
}

export function BadgeProgressList({ badgeProgress, isLoading }: BadgeProgressListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-20 rounded-lg bg-gray-200"></div>
          </div>
        ))}
      </div>
    );
  }

  if (badgeProgress.length === 0) {
    return (
      <div className="py-6 text-center">
        <TrendingUp className="mx-auto h-8 w-8 text-gray-400" />
        <p className="mt-2 text-xs text-gray-500">
          ¡Has desbloqueado todas las insignias!
        </p>
      </div>
    );
  }

  // Show top 5 closest badges
  const topBadges = badgeProgress.slice(0, 5);

  return (
    <div className="space-y-3">
      {topBadges.map((progress) => (
        <BadgeProgressCard key={progress.badge.id} progress={progress} />
      ))}
    </div>
  );
}

interface BadgeProgressCardProps {
  progress: BadgeProgress;
}

function BadgeProgressCard({ progress }: BadgeProgressCardProps) {
  const { badge, currentProgress, targetProgress, percentage } = progress;

  const rarityColors = {
    COMMON: 'border-gray-300',
    RARE: 'border-blue-300',
    EPIC: 'border-purple-300',
    LEGENDARY: 'border-yellow-300',
  };

  return (
    <div className={`rounded-lg border-2 p-3 ${rarityColors[badge.rarity]}`}>
      <div className="flex items-start gap-3">
        <div className="text-2xl">{badge.icon || '🏆'}</div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">{badge.name}</p>
          <p className="text-xs text-gray-600">{badge.description}</p>

          <div className="mt-2">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>
                {currentProgress} / {targetProgress}
              </span>
              <span className="font-semibold">{Math.round(percentage)}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
