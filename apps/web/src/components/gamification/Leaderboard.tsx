'use client';

import { LeaderboardEntry } from '@/types/gamification';
import { Trophy, Medal, Award } from 'lucide-react';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  isLoading: boolean;
  currentUserId?: string;
}

export function Leaderboard({ entries, isLoading, currentUserId }: LeaderboardProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-16 rounded-lg bg-gray-200"></div>
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="py-8 text-center">
        <Trophy className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm text-gray-500">
          No hay datos del leaderboard
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry, index) => (
        <LeaderboardRow
          key={entry.user.id}
          entry={entry}
          position={index + 1}
          isCurrentUser={entry.user.id === currentUserId}
        />
      ))}
    </div>
  );
}

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  position: number;
  isCurrentUser: boolean;
}

function LeaderboardRow({ entry, position, isCurrentUser }: LeaderboardRowProps) {
  const positionIcon = {
    1: <Trophy className="h-5 w-5 text-yellow-500" />,
    2: <Medal className="h-5 w-5 text-gray-400" />,
    3: <Medal className="h-5 w-5 text-amber-600" />,
  }[position];

  return (
    <div
      className={`flex items-center justify-between rounded-lg p-4 transition-colors ${
        isCurrentUser
          ? 'bg-blue-50 ring-2 ring-blue-500'
          : 'bg-gray-50 hover:bg-gray-100'
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Position */}
        <div className="flex w-8 items-center justify-center">
          {positionIcon || (
            <span className="text-lg font-bold text-gray-500">#{position}</span>
          )}
        </div>

        {/* User Info */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: entry.rank.color }}
          >
            {entry.user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-gray-900">
              {entry.user.fullName}
              {isCurrentUser && (
                <span className="ml-2 text-xs text-blue-600">(Tú)</span>
              )}
            </p>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span>{entry.rank.icon} {entry.rank.name}</span>
              {entry.badgeCount > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3 w-3" />
                    {entry.badgeCount}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Points */}
      <div className="text-right">
        <p className="text-lg font-bold text-gray-900">
          {entry.points.toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">puntos</p>
      </div>
    </div>
  );
}
