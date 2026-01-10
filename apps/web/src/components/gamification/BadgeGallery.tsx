'use client';

import { UserBadge } from '@/types/gamification';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Award } from 'lucide-react';

interface BadgeGalleryProps {
  badges: UserBadge[];
  isLoading: boolean;
}

export function BadgeGallery({ badges, isLoading }: BadgeGalleryProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-24 rounded-lg bg-gray-200"></div>
          </div>
        ))}
      </div>
    );
  }

  if (badges.length === 0) {
    return (
      <div className="py-8 text-center">
        <Award className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm text-gray-500">
          Aún no has ganado ninguna insignia
        </p>
        <p className="mt-1 text-xs text-gray-400">
          Completa actividades para desbloquear insignias
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {badges.map((userBadge) => (
        <BadgeCard key={userBadge.id} userBadge={userBadge} />
      ))}
    </div>
  );
}

interface BadgeCardProps {
  userBadge: UserBadge;
}

function BadgeCard({ userBadge }: BadgeCardProps) {
  const { badge, earnedAt } = userBadge;

  const rarityColors = {
    COMMON: 'bg-gray-100 border-gray-300',
    RARE: 'bg-blue-100 border-blue-300',
    EPIC: 'bg-purple-100 border-purple-300',
    LEGENDARY: 'bg-yellow-100 border-yellow-300',
  };

  return (
    <div
      className={`group relative cursor-pointer rounded-lg border-2 p-4 transition-all hover:scale-105 hover:shadow-lg ${
        rarityColors[badge.rarity] || rarityColors.COMMON
      }`}
      title={badge.description}
    >
      <div className="text-center">
        <div className="mb-2 text-4xl">{badge.icon || '🏆'}</div>
        <p className="text-xs font-semibold text-gray-900">{badge.name}</p>
        <p className="mt-1 text-xs text-gray-600">
          {formatDistanceToNow(new Date(earnedAt), {
            addSuffix: true,
            locale: es,
          })}
        </p>
      </div>

      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white group-hover:block">
        <p className="whitespace-nowrap">{badge.description}</p>
        <div className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 rotate-45 bg-gray-900"></div>
      </div>
    </div>
  );
}
