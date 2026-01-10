'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, territoriesApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { FilterPanel, AnalyticsFilters } from '@/components/analytics/FilterPanel';

type ReportType = 'activities' | 'users' | 'territories' | 'gamification';

// Helper function to download blob
const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
};

export default function ReportesPage() {
  const { user } = useAuthStore();
  const campaignId = user?.campaignId;
  const [selectedReport, setSelectedReport] = useState<ReportType>('activities');
  const [filters, setFilters] = useState<AnalyticsFilters>({});

  // Fetch available reports
  const { data: availableReports } = useQuery({
    queryKey: ['reports', 'available', campaignId],
    queryFn: () => reportsApi.getAvailableReports(campaignId!),
    enabled: !!campaignId,
  });

  // Fetch territories for filter
  const { data: territories } = useQuery({
    queryKey: ['territories', campaignId],
    queryFn: () => territoriesApi.getAll(campaignId!),
    enabled: !!campaignId,
  });

  // Fetch activities report
  const { data: activitiesReport, isLoading: loadingActivities } = useQuery({
    queryKey: ['reports', 'activities', campaignId, filters],
    queryFn: () => reportsApi.getActivitiesReport(campaignId!, {
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      territoryId: filters.territoryId,
      includeDetails: false,
    }),
    enabled: !!campaignId && selectedReport === 'activities',
  });

  // Fetch users report
  const { data: usersReport, isLoading: loadingUsers } = useQuery({
    queryKey: ['reports', 'users', campaignId, filters],
    queryFn: () => reportsApi.getUsersReport(campaignId!, {
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      territoryId: filters.territoryId,
      role: filters.role,
    }),
    enabled: !!campaignId && selectedReport === 'users',
  });

  // Fetch territories report
  const { data: territoriesReport, isLoading: loadingTerritories } = useQuery({
    queryKey: ['reports', 'territories', campaignId, filters],
    queryFn: () => reportsApi.getTerritoriesReport(campaignId!, {
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      territoryId: filters.territoryId,
    }),
    enabled: !!campaignId && selectedReport === 'territories',
  });

  // Fetch gamification report
  const { data: gamificationReport, isLoading: loadingGamification } = useQuery({
    queryKey: ['reports', 'gamification', campaignId, filters],
    queryFn: () => reportsApi.getGamificationReport(campaignId!, {
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    }),
    enabled: !!campaignId && selectedReport === 'gamification',
  });

  const isLoading = loadingActivities || loadingUsers || loadingTerritories || loadingGamification;
  const [isExporting, setIsExporting] = useState(false);

  const reportTabs = [
    { id: 'activities', label: 'Actividades', icon: '📊' },
    { id: 'users', label: 'Usuarios', icon: '👥' },
    { id: 'territories', label: 'Territorios', icon: '🗺️' },
    { id: 'gamification', label: 'Gamificación', icon: '🏆' },
  ];

  const handleExport = async (format: 'PDF' | 'EXCEL') => {
    if (!campaignId) return;

    setIsExporting(true);
    try {
      let blob: Blob;
      let filename: string;

      switch (selectedReport) {
        case 'activities':
          blob = await reportsApi.exportActivitiesReport(campaignId, format, {
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            territoryId: filters.territoryId,
          });
          filename = `reporte-actividades.${format === 'PDF' ? 'pdf' : 'xlsx'}`;
          break;
        case 'users':
          blob = await reportsApi.exportUsersReport(campaignId, format, {
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            territoryId: filters.territoryId,
            role: filters.role,
          });
          filename = `reporte-usuarios.${format === 'PDF' ? 'pdf' : 'xlsx'}`;
          break;
        case 'territories':
          blob = await reportsApi.exportTerritoriesReport(campaignId, format, {
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            territoryId: filters.territoryId,
          });
          filename = `reporte-territorios.${format === 'PDF' ? 'pdf' : 'xlsx'}`;
          break;
        case 'gamification':
          blob = await reportsApi.exportGamificationReport(campaignId, format, {
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
          });
          filename = `reporte-gamificacion.${format === 'PDF' ? 'pdf' : 'xlsx'}`;
          break;
        default:
          return;
      }

      downloadBlob(blob, filename);
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Error al exportar el reporte. Por favor intente de nuevo.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Reportes</h1>
          <p className="text-gray-600">Reportes detallados de la campaña</p>
        </div>

        {/* Export Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('PDF')}
            disabled={isExporting || isLoading}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {isExporting ? 'Exportando...' : 'Exportar PDF'}
          </button>
          <button
            onClick={() => handleExport('EXCEL')}
            disabled={isExporting || isLoading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {isExporting ? 'Exportando...' : 'Exportar Excel'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <FilterPanel
        filters={filters}
        onFiltersChange={setFilters}
        territories={territories || []}
        showTerritoryFilter={selectedReport !== 'gamification'}
        showRoleFilter={selectedReport === 'users'}
      />

      {/* Report Type Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {reportTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedReport(tab.id as ReportType)}
                className={`
                  py-4 px-6 border-b-2 font-medium text-sm flex items-center gap-2
                  ${selectedReport === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Report Content */}
        <div className="p-6">
          {isLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-8 w-48 bg-gray-200 rounded"></div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Activities Report */}
              {selectedReport === 'activities' && activitiesReport && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Actividades</p>
                      <p className="text-2xl font-bold">{activitiesReport.summary.totalActivities}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Aprobadas</p>
                      <p className="text-2xl font-bold text-green-600">{activitiesReport.summary.approvedActivities}</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Puntos Totales</p>
                      <p className="text-2xl font-bold text-yellow-600">{activitiesReport.summary.totalPoints}</p>
                    </div>
                  </div>

                  {/* By Type */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Por Tipo de Actividad</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {activitiesReport.byType.map((type: any) => (
                          <div key={type.typeCode} className="flex justify-between items-center">
                            <span className="font-medium">{type.typeName}</span>
                            <div className="flex gap-4 text-sm">
                              <span className="text-gray-600">Total: {type.count}</span>
                              <span className="text-green-600">Aprobadas: {type.approved}</span>
                              <span className="text-yellow-600">Puntos: {type.totalPoints}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* By Territory */}
                  {activitiesReport.byTerritory && (
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Por Territorio</h3>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="space-y-2">
                          {activitiesReport.byTerritory.map((territory: any) => (
                            <div key={territory.territoryName} className="flex justify-between items-center">
                              <div>
                                <span className="font-medium">{territory.territoryName}</span>
                                <span className="text-sm text-gray-500 ml-2">({territory.territoryType})</span>
                              </div>
                              <div className="flex gap-4 text-sm">
                                <span className="text-gray-600">Total: {territory.count}</span>
                                <span className="text-green-600">Aprobadas: {territory.approved}</span>
                                <span className="text-yellow-600">Puntos: {territory.totalPoints}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Top Performers */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Top Activistas</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {activitiesReport.topPerformers.map((performer: any, index: number) => (
                          <div key={performer.email} className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <span className="text-xl font-bold text-gray-300">#{index + 1}</span>
                              <div>
                                <p className="font-medium">{performer.fullName}</p>
                                <p className="text-sm text-gray-500">{performer.email} • {performer.role}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-blue-600">{performer.totalPoints} pts</p>
                              <p className="text-sm text-gray-600">{performer.approvedCount} actividades</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Users Report */}
              {selectedReport === 'users' && usersReport && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Usuarios</p>
                      <p className="text-2xl font-bold">{usersReport.summary.totalUsers}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Puntos Totales</p>
                      <p className="text-2xl font-bold text-green-600">{usersReport.summary.totalPoints}</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Promedio Puntos</p>
                      <p className="text-2xl font-bold text-purple-600">{Math.round(usersReport.summary.avgPoints)}</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Actividades</p>
                      <p className="text-2xl font-bold text-yellow-600">{usersReport.summary.totalActivities}</p>
                    </div>
                  </div>

                  {/* By Role */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Por Rol</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {usersReport.byRole.map((role: any) => (
                          <div key={role.role} className="flex justify-between items-center">
                            <span className="font-medium">{role.role}</span>
                            <div className="flex gap-4 text-sm">
                              <span className="text-gray-600">Usuarios: {role.count}</span>
                              <span className="text-green-600">Puntos: {role.totalPoints}</span>
                              <span className="text-blue-600">Actividades: {role.totalActivities}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* By Rank */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Por Rango</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {usersReport.byRank.map((rank: any) => (
                          <div key={rank.rankCode} className="flex justify-between items-center">
                            <span className="font-medium">{rank.rankName || 'Sin rango'}</span>
                            <span className="text-gray-600">Usuarios: {rank.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Top Users */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Top Usuarios</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {usersReport.topUsers.slice(0, 20).map((user: any, index: number) => (
                          <div key={user.email} className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <span className="text-xl font-bold text-gray-300">#{index + 1}</span>
                              <div>
                                <p className="font-medium">{user.fullName}</p>
                                <p className="text-sm text-gray-500">
                                  {user.email} • {user.role} • {user.rankName || 'Sin rango'}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-blue-600">{user.points} pts</p>
                              <p className="text-sm text-gray-600">
                                {user.totalActivities} act. • Racha: {user.currentStreak}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Territories Report */}
              {selectedReport === 'territories' && territoriesReport && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Territorios</p>
                      <p className="text-2xl font-bold">{territoriesReport.summary.totalTerritories}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Usuarios</p>
                      <p className="text-2xl font-bold text-green-600">{territoriesReport.summary.totalUsers}</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Actividades</p>
                      <p className="text-2xl font-bold text-purple-600">{territoriesReport.summary.totalActivities}</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Puntos</p>
                      <p className="text-2xl font-bold text-yellow-600">{territoriesReport.summary.totalPoints}</p>
                    </div>
                  </div>

                  {/* Territory Details */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Detalles por Territorio</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-3">
                        {territoriesReport.territories.map((territory: any) => (
                          <div key={territory.territoryId} className="bg-white p-4 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-semibold text-lg">{territory.territoryName}</h4>
                                <p className="text-sm text-gray-500">{territory.territoryType}</p>
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-4 mt-3">
                              <div>
                                <p className="text-xs text-gray-500">Usuarios</p>
                                <p className="text-lg font-semibold">{territory.userCount}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Actividades</p>
                                <p className="text-lg font-semibold">{territory.totalActivities}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Aprobadas</p>
                                <p className="text-lg font-semibold text-green-600">{territory.approvedActivities}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Puntos</p>
                                <p className="text-lg font-semibold text-yellow-600">{territory.totalPoints}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Gamification Report */}
              {selectedReport === 'gamification' && gamificationReport && (
                <div className="space-y-6">
                  {/* Points Distribution */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Distribución de Puntos</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {gamificationReport.pointsDistribution.map((range: any) => (
                          <div key={range.range} className="flex justify-between items-center">
                            <span className="font-medium">{range.range} puntos</span>
                            <span className="text-gray-600">{range.count} usuarios</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Rank Distribution */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Distribución de Rangos</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {gamificationReport.rankDistribution.map((rank: any) => (
                          <div key={rank.rankCode} className="flex justify-between items-center">
                            <div>
                              <span className="font-medium">{rank.rankName}</span>
                              <span className="text-sm text-gray-500 ml-2">
                                ({rank.minPoints} - {rank.maxPoints || '∞'} pts)
                              </span>
                            </div>
                            <span className="text-gray-600">{rank.count} usuarios</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Badge Statistics */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Estadísticas de Insignias</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-2">
                        {gamificationReport.badgeStats.map((badge: any) => (
                          <div key={badge.badgeCode} className="flex justify-between items-center">
                            <div>
                              <span className="font-medium">{badge.badgeName}</span>
                              <p className="text-sm text-gray-500">{badge.description}</p>
                            </div>
                            <span className="text-gray-600">{badge.earnedCount} otorgadas</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
