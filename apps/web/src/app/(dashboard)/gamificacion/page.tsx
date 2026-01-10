'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { gamificationApi } from '@/lib/api';
import { Trophy, TrendingUp, Award, Users } from 'lucide-react';
import { PointsWidget } from '@/components/gamification/PointsWidget';
import { RankCard } from '@/components/gamification/RankCard';
import { BadgeGallery } from '@/components/gamification/BadgeGallery';
import { Leaderboard } from '@/components/gamification/Leaderboard';
import { BadgeProgressList } from '@/components/gamification/BadgeProgressList';

export default function GamificacionPage() {
  const { user } = useAuthStore();

  // Fetch profile
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['gamification-profile', user?.campaignId],
    queryFn: () => gamificationApi.getProfile(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Fetch leaderboard
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery({
    queryKey: ['leaderboard', user?.campaignId],
    queryFn: () => gamificationApi.getLeaderboard(user!.campaignId!, 10),
    enabled: !!user?.campaignId,
  });

  // Fetch user ranking
  const { data: ranking } = useQuery({
    queryKey: ['ranking', user?.campaignId],
    queryFn: () => gamificationApi.getRanking(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Gamificación</h1>
        <p className="mt-2 text-gray-600">
          Sigue tu progreso, gana insignias y compite en el ranking
        </p>
      </div>

      {/* Profile Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Points Widget */}
        <PointsWidget
          points={profile?.points}
          ranking={ranking}
          isLoading={profileLoading}
        />

        {/* Rank Card */}
        <RankCard
          rankProgress={profile?.rank}
          isLoading={profileLoading}
        />

        {/* Badges Summary */}
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Insignias</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {profile?.badges?.length || 0}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Insignias obtenidas
              </p>
            </div>
            <div className="rounded-full bg-purple-100 p-3 text-purple-600">
              <Award className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column - 2/3 width */}
        <div className="space-y-6 lg:col-span-2">
          {/* Leaderboard */}
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              <h2 className="text-xl font-semibold text-gray-900">
                Tabla de Posiciones
              </h2>
            </div>
            <Leaderboard
              entries={leaderboard || []}
              isLoading={leaderboardLoading}
              currentUserId={user.id}
            />
          </div>

          {/* My Badges */}
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-purple-500" />
              <h2 className="text-xl font-semibold text-gray-900">
                Mis Insignias
              </h2>
            </div>
            <BadgeGallery
              badges={profile?.badges || []}
              isLoading={profileLoading}
            />
          </div>
        </div>

        {/* Right Column - 1/3 width */}
        <div className="space-y-6">
          {/* Badge Progress */}
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Próximas Insignias
              </h2>
            </div>
            <BadgeProgressList
              badgeProgress={profile?.badgeProgress || []}
              isLoading={profileLoading}
            />
          </div>

          {/* Rank Distribution - Coming Soon */}
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-green-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Distribución de Rangos
              </h2>
            </div>
            <p className="text-sm text-gray-500">
              Visualización próximamente...
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
