'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { campaignsApi } from '@/lib/api';
import { analyticsApi } from '@/lib/api';

export default function CampanaPage() {
  const user = useAuthStore((state) => state.user);

  // Datos de la campaña
  const { data: campaign, isLoading: loadingCampaign } = useQuery({
    queryKey: ['campaign', user?.campaignId],
    queryFn: () => campaignsApi.getById(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Estadísticas de la campaña
  const { data: stats } = useQuery({
    queryKey: ['campaign', 'stats', user?.campaignId],
    queryFn: () => campaignsApi.getStats(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Overview de analytics
  const { data: overview } = useQuery({
    queryKey: ['analytics', 'overview', user?.campaignId],
    queryFn: () => analyticsApi.getOverview(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  if (loadingCampaign) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">No se pudo cargar la información de la campaña</p>
        </div>
      </div>
    );
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDaysRemaining = () => {
    const end = new Date(campaign.endDate);
    const today = new Date();
    const diff = end.getTime() - today.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  const daysRemaining = getDaysRemaining();
  const campaignProgress = campaign.startDate && campaign.endDate ? (() => {
    const start = new Date(campaign.startDate).getTime();
    const end = new Date(campaign.endDate).getTime();
    const now = Date.now();
    return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  })() : 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{campaign.name}</h1>
        <p className="mt-2 text-gray-600">Información general de la campaña</p>
      </div>

      {/* Estado de la campaña */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Estado de la Campaña</h2>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            campaign.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
            campaign.status === 'DRAFT' ? 'bg-gray-100 text-gray-800' :
            campaign.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
            campaign.status === 'COMPLETED' ? 'bg-blue-100 text-blue-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {campaign.status === 'ACTIVE' ? 'Activa' :
             campaign.status === 'DRAFT' ? 'Borrador' :
             campaign.status === 'PAUSED' ? 'Pausada' :
             campaign.status === 'COMPLETED' ? 'Completada' :
             campaign.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Fechas */}
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Duración</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-700">Inicio:</span>
                <span className="font-medium">{formatDate(campaign.startDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-700">Fin:</span>
                <span className="font-medium">{formatDate(campaign.endDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-700">Días restantes:</span>
                <span className={`font-medium ${daysRemaining < 30 ? 'text-red-600' : 'text-green-600'}`}>
                  {daysRemaining > 0 ? `${daysRemaining} días` : 'Finalizada'}
                </span>
              </div>
            </div>
          </div>

          {/* Progreso */}
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Progreso Temporal</h3>
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Avance</span>
                <span className="font-medium">{campaignProgress.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${campaignProgress}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Estadísticas principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Usuarios</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.totalUsers?.toLocaleString() || overview?.totalUsers?.toLocaleString() || '0'}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Actividades</p>
              <p className="text-2xl font-bold text-gray-900">
                {overview?.totalActivities?.toLocaleString() || '0'}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Puntos Totales</p>
              <p className="text-2xl font-bold text-gray-900">
                {overview?.totalPoints?.toLocaleString() || '0'}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Usuarios Activos</p>
              <p className="text-2xl font-bold text-gray-900">
                {overview?.activeUsers?.toLocaleString() || '0'}
              </p>
              <p className="text-xs text-gray-500 mt-1">Últimos 30 días</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Información adicional */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Organización */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Información Técnica</h2>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-gray-600">ID de Campaña</p>
              <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{campaign.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Schema de Base de Datos</p>
              <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{campaign.schemaName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Fecha de Creación</p>
              <p className="text-sm">{formatDate(campaign.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Última Actualización</p>
              <p className="text-sm">{formatDate(campaign.updatedAt)}</p>
            </div>
          </div>
        </div>

        {/* Configuración */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Configuración</h2>
          <div className="space-y-3">
            {campaign.branding && (
              <div>
                <p className="text-sm text-gray-600 mb-2">Branding</p>
                <div className="text-sm bg-gray-50 p-3 rounded">
                  {campaign.branding.logo && (
                    <p><span className="font-medium">Logo:</span> Configurado</p>
                  )}
                  {campaign.branding.colors && (
                    <p><span className="font-medium">Colores:</span> Personalizado</p>
                  )}
                  {campaign.branding.domain && (
                    <p><span className="font-medium">Dominio:</span> {campaign.branding.domain}</p>
                  )}
                </div>
              </div>
            )}
            {campaign.settings && (
              <div>
                <p className="text-sm text-gray-600 mb-2">Configuraciones Adicionales</p>
                <div className="text-sm bg-gray-50 p-3 rounded">
                  <p className="text-gray-600">Configuración personalizada activa</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-4">Accesos Rápidos</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <a href="/usuarios" className="p-3 bg-white rounded-md hover:shadow-md transition-shadow text-center">
            <p className="font-medium text-gray-900">Usuarios</p>
          </a>
          <a href="/actividades" className="p-3 bg-white rounded-md hover:shadow-md transition-shadow text-center">
            <p className="font-medium text-gray-900">Actividades</p>
          </a>
          <a href="/analiticas" className="p-3 bg-white rounded-md hover:shadow-md transition-shadow text-center">
            <p className="font-medium text-gray-900">Analíticas</p>
          </a>
          <a href="/reportes" className="p-3 bg-white rounded-md hover:shadow-md transition-shadow text-center">
            <p className="font-medium text-gray-900">Reportes</p>
          </a>
        </div>
      </div>
    </div>
  );
}
