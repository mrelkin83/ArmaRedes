'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { analyticsApi, territoriesApi } from '@/lib/api';
import { UserGrowthChart } from '@/components/analytics/UserGrowthChart';
import { ActivitiesPieChart } from '@/components/analytics/ActivitiesPieChart';
import { PointsDistributionChart } from '@/components/analytics/PointsDistributionChart';
import { UsersByRoleChart } from '@/components/analytics/UsersByRoleChart';
import { LeaderboardTable } from '@/components/analytics/LeaderboardTable';
import { FilterPanel, AnalyticsFilters } from '@/components/analytics/FilterPanel';
import { Users, Activity, TrendingUp, Award, BarChart3, FileDown, FileSpreadsheet } from 'lucide-react';
import { exportLeaderboardToPDF, exportAnalyticsToPDF } from '@/lib/exportUtils';
import { toast } from 'sonner';

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const [filters, setFilters] = useState<AnalyticsFilters>({});

  // Fetch territories for filter
  const { data: territories } = useQuery({
    queryKey: ['territories', user?.campaignId],
    queryFn: () => territoriesApi.getAll(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Fetch all analytics data with filters
  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ['analytics', 'overview', user?.campaignId, filters],
    queryFn: () => analyticsApi.getOverview(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  const { data: userStats } = useQuery({
    queryKey: ['analytics', 'users', user?.campaignId, filters],
    queryFn: () => analyticsApi.getUserStats(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  const { data: activityStats } = useQuery({
    queryKey: ['analytics', 'activities', user?.campaignId, filters],
    queryFn: () => analyticsApi.getActivityStats(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  const { data: userGrowth } = useQuery({
    queryKey: ['analytics', 'timeline', 'users', user?.campaignId, filters],
    queryFn: () => analyticsApi.getUserGrowthTimeline(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  const { data: pointsDistribution } = useQuery({
    queryKey: ['analytics', 'points', 'distribution', user?.campaignId, filters],
    queryFn: () => analyticsApi.getPointsDistribution(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  const { data: leaderboard } = useQuery({
    queryKey: ['analytics', 'leaderboard', user?.campaignId, filters],
    queryFn: () => analyticsApi.getLeaderboard(user!.campaignId!, filters, 10),
    enabled: !!user?.campaignId,
  });

  const { data: activitiesByCategory } = useQuery({
    queryKey: ['analytics', 'activities', 'by-category', user?.campaignId, filters],
    queryFn: () => analyticsApi.getActivitiesByCategory(user!.campaignId!, filters),
    enabled: !!user?.campaignId,
  });

  if (!user) {
    return <div>Cargando...</div>;
  }

  if (loadingOverview) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Cargando analíticas...</p>
        </div>
      </div>
    );
  }

  // Transform activities by category data for pie chart
  const activitiesByCategoryData = activitiesByCategory?.reduce((acc: Record<string, number>, item: any) => {
    acc[item.category] = item.count;
    return acc;
  }, {}) || {};

  const handleExportPDF = () => {
    if (!overview || !userStats || !activityStats) {
      toast.error('Esperando datos para exportar');
      return;
    }

    try {
      exportAnalyticsToPDF(overview, userStats, activityStats, 'ArmaRedes');
      toast.success('Reporte PDF generado exitosamente');
    } catch (error) {
      toast.error('Error al generar PDF');
      console.error(error);
    }
  };

  const handleExportLeaderboardPDF = () => {
    if (!leaderboard) {
      toast.error('No hay datos del leaderboard');
      return;
    }

    try {
      exportLeaderboardToPDF(leaderboard, 'ArmaRedes');
      toast.success('Leaderboard PDF generado exitosamente');
    } catch (error) {
      toast.error('Error al generar PDF');
      console.error(error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analíticas</h1>
          <p className="mt-2 text-gray-600">Estadísticas y métricas de la campaña</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            disabled={!overview}
          >
            <FileDown className="h-5 w-5" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <FilterPanel
        filters={filters}
        onFiltersChange={setFilters}
        territories={territories || []}
        showTerritoryFilter={true}
        showRoleFilter={true}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Usuarios"
          value={overview?.totalUsers || 0}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Usuarios Activos (30d)"
          value={overview?.activeUsers || 0}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Total Actividades"
          value={overview?.totalActivities || 0}
          icon={Activity}
          color="purple"
        />
        <StatCard
          title="Total Puntos"
          value={overview?.totalPoints?.toLocaleString() || '0'}
          icon={Award}
          color="yellow"
        />
      </div>

      {/* Charts Row 1 - User Growth and Activities by Category */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {userGrowth && <UserGrowthChart data={userGrowth} />}
        {activitiesByCategoryData && Object.keys(activitiesByCategoryData).length > 0 && (
          <ActivitiesPieChart data={activitiesByCategoryData} />
        )}
      </div>

      {/* Charts Row 2 - Points Distribution and Users by Role */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {pointsDistribution && <PointsDistributionChart data={pointsDistribution} />}
        {userStats?.byRole && <UsersByRoleChart data={userStats.byRole} />}
      </div>

      {/* Activity Status Summary */}
      {activityStats?.byStatus && (
        <div className="rounded-lg bg-white p-6 shadow">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">Resumen de Actividades</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {activityStats.byStatus.map((item: any) => (
              <div key={item.status} className="rounded-lg border border-gray-200 p-4">
                <p className="text-sm text-gray-600">{getStatusLabel(item.status)}</p>
                <p className="mt-1 text-2xl font-semibold text-gray-900">{item.count}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {leaderboard && <LeaderboardTable data={leaderboard} limit={10} />}

      {/* Top Performers */}
      {activityStats?.topPerformers && activityStats.topPerformers.length > 0 && (
        <div className="rounded-lg bg-white p-6 shadow">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">Top Performers (Actividades Aprobadas)</h3>
          <div className="space-y-3">
            {activityStats.topPerformers.map((performer: any, index: number) => (
              <div
                key={performer.userId}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
              >
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-gray-400">#{index + 1}</span>
                  <div>
                    <p className="font-medium text-gray-900">{performer.fullName}</p>
                    <p className="text-sm text-gray-500">{performer.email}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {performer.activityCount} actividades
                  </p>
                  <p className="text-sm text-gray-500">{performer.totalPoints} puntos</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number | string;
  icon: any;
  color: 'blue' | 'green' | 'purple' | 'yellow';
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  };

  const iconColorClasses = {
    blue: 'text-blue-600',
    green: 'text-green-600',
    purple: 'text-purple-600',
    yellow: 'text-yellow-600',
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`mt-2 text-3xl font-bold ${colorClasses[color]}`}>{value}</p>
        </div>
        <Icon className={`h-8 w-8 ${iconColorClasses[color]}`} />
      </div>
    </div>
  );
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    PENDING: 'Pendientes',
    APPROVED: 'Aprobadas',
    REJECTED: 'Rechazadas',
    IN_REVIEW: 'En Revisión',
  };
  return labels[status] || status;
}
