'use client';

import { RankProgress } from '@/types/gamification';
import { Crown, TrendingUp } from 'lucide-react';

interface RankCardProps {
  rankProgress?: RankProgress;
  isLoading: boolean;
}

export function RankCard({ rankProgress, isLoading }: RankCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg bg-white p-6 shadow">
        <div className="animate-pulse">
          <div className="h-4 w-16 rounded bg-gray-200"></div>
          <div className="mt-2 h-8 w-32 rounded bg-gray-200"></div>
        </div>
      </div>
    );
  }

  if (!rankProgress) {
    return (
      <div className="rounded-lg bg-white p-6 shadow">
        <p className="text-sm text-gray-500">No hay datos de rango</p>
      </div>
    );
  }

  const { currentRank, nextRank, progressPercentage, pointsToNextRank, isMaxRank } = rankProgress;

  return (
    <div
      className="rounded-lg p-6 shadow-lg"
      style={{
        background: `linear-gradient(135deg, ${currentRank.color}dd, ${currentRank.color}ee)`,
      }}
    >
      <div className="flex items-center justify-between text-white">
        <div className="flex-1">
          <p className="text-sm font-medium opacity-90">Rango Actual</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl">{currentRank.icon}</span>
            <h3 className="text-2xl font-bold">{currentRank.name}</h3>
          </div>

          {!isMaxRank && nextRank && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs opacity-90">
                <span>Progreso hacia {nextRank.name}</span>
                <span>{Math.round(progressPercentage)}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white bg-opacity-30">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <p className="mt-2 text-xs opacity-90">
                {pointsToNextRank} puntos para el siguiente rango
              </p>
            </div>
          )}

          {isMaxRank && (
            <div className="mt-3 flex items-center gap-1 text-sm">
              <Crown className="h-4 w-4" />
              <span>¡Rango máximo alcanzado!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
