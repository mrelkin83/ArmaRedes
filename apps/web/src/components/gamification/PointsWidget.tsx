'use client';

import { PointsStats, UserRanking } from '@/types/gamification';
import { Trophy, TrendingUp, Award } from 'lucide-react';

interface PointsWidgetProps {
  points?: PointsStats;
  ranking?: UserRanking;
  isLoading: boolean;
}

export function PointsWidget({ points, ranking, isLoading }: PointsWidgetProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg bg-white p-6 shadow">
        <div className="animate-pulse">
          <div className="h-4 w-20 rounded bg-gray-200"></div>
          <div className="mt-2 h-8 w-24 rounded bg-gray-200"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 p-6 text-white shadow-lg">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-blue-100">Puntos Totales</p>
          <p className="mt-2 text-4xl font-bold">{points?.totalPoints || 0}</p>
          {ranking && (
            <div className="mt-3 flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Trophy className="h-4 w-4" />
                <span>Posición #{ranking.position}</span>
              </div>
              <div className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                <span>Top {Math.round(ranking.percentile)}%</span>
              </div>
            </div>
          )}
        </div>
        <div className="rounded-full bg-white bg-opacity-20 p-3">
          <Award className="h-8 w-8" />
        </div>
      </div>
    </div>
  );
}
