'use client';

import { Trophy, TrendingUp, Zap } from 'lucide-react';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  fullName: string;
  email: string;
  role: string;
  points: number;
  totalActivities: number;
  currentStreak: number;
}

interface LeaderboardTableProps {
  data: LeaderboardEntry[];
  limit?: number;
}

const ROLE_LABELS: Record<string, string> = {
  CAMPAIGN_ADMIN: 'Admin',
  COMANDO_CENTRAL: 'Comando',
  LIDER_NODO: 'Líder',
  COORDINADOR: 'Coord.',
  ACTIVISTA: 'Activista',
  TESTIGO_ELECTORAL: 'Testigo',
  AUDITOR: 'Auditor',
};

export function LeaderboardTable({ data, limit = 10 }: LeaderboardTableProps) {
  const topUsers = data.slice(0, limit);

  const getMedalColor = (rank: number) => {
    if (rank === 1) return 'text-yellow-500';
    if (rank === 2) return 'text-gray-400';
    if (rank === 3) return 'text-orange-600';
    return 'text-gray-600';
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Tabla de Clasificación</h3>
        <Trophy className="h-5 w-5 text-yellow-500" />
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Rank
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Usuario
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Rol
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                Puntos
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                Actividades
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                Racha
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {topUsers.map((entry) => (
              <tr key={entry.userId} className="hover:bg-gray-50">
                <td className="whitespace-nowrap px-3 py-4">
                  <div className="flex items-center">
                    <span className={`text-lg font-bold ${getMedalColor(entry.rank)}`}>
                      #{entry.rank}
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <div className="flex items-center">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                      {entry.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-4">
                      <div className="font-medium text-gray-900">{entry.fullName}</div>
                      <div className="text-sm text-gray-500">{entry.email}</div>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
                    {ROLE_LABELS[entry.role] || entry.role}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="font-semibold text-gray-900">{entry.points.toLocaleString()}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <span className="text-gray-900">{entry.totalActivities}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Zap className="h-4 w-4 text-orange-500" />
                    <span className="text-gray-900">{entry.currentStreak} días</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
