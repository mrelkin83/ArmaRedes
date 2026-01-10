'use client';

import { useMyStats } from '@/hooks/useGenealogy';
import {
  Users,
  TrendingUp,
  Target,
  Award,
  Activity,
  Loader2,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

/**
 * 🔴 CONTRATO TÉCNICO: Estadísticas Genealógicas
 * Métricas del Árbol de Poder
 */

export function GenealogyStats() {
  const { data: stats, isLoading, error } = useMyStats();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-gray-200 bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="text-red-800">Error al cargar estadísticas</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-1 text-2xl font-bold text-gray-900">Estadísticas de Red</h2>
        <p className="text-sm text-gray-600">Panorama de tu estructura genealógica</p>
      </div>

      {/* Métricas Principales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Descendientes */}
        <div className="rounded-lg bg-white p-6 shadow transition hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Red</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.totalDescendants}</p>
            </div>
            <div className="rounded-full bg-blue-100 p-3">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Todos los miembros en tu árbol genealógico
          </p>
        </div>

        {/* Hijos Directos */}
        <div className="rounded-lg bg-white p-6 shadow transition hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Hijos Directos</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.directChildren}</p>
            </div>
            <div className="rounded-full bg-green-100 p-3">
              <Target className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">Personas que reclutaste directamente</p>
        </div>

        {/* Profundidad Máxima */}
        <div className="rounded-lg bg-white p-6 shadow transition hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Profundidad</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.maxDepth}</p>
            </div>
            <div className="rounded-full bg-purple-100 p-3">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">Niveles de tu árbol genealógico</p>
        </div>

        {/* Miembros Activos */}
        <div className="rounded-lg bg-white p-6 shadow transition hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Activos (30d)</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats.activeMembers}</p>
            </div>
            <div className="rounded-full bg-amber-100 p-3">
              <Activity className="h-6 w-6 text-amber-600" />
            </div>
          </div>
          <p className="mt-4 text-xs text-gray-500">
            {stats.totalDescendants > 0
              ? `${((stats.activeMembers / stats.totalDescendants) * 100).toFixed(1)}% de actividad`
              : 'Sin datos'}
          </p>
        </div>
      </div>

      {/* Puntos Totales */}
      <div className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-100">Puntos Totales de Red</p>
            <p className="mt-2 text-4xl font-bold">{stats.totalPoints.toLocaleString()}</p>
            <p className="mt-2 text-sm text-blue-100">
              Suma de puntos de todos tus descendientes
            </p>
          </div>
          <div className="rounded-full bg-white/20 p-4">
            <Award className="h-8 w-8" />
          </div>
        </div>
      </div>

      {/* Crecimiento */}
      <div className="rounded-lg bg-white p-6 shadow">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">Crecimiento de Red</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Hoy */}
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Hoy</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  +{stats.growthRate.daily}
                </p>
              </div>
              {stats.growthRate.daily > 0 ? (
                <ChevronUp className="h-6 w-6 text-green-600" />
              ) : (
                <ChevronDown className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">Nuevos miembros últimas 24h</p>
          </div>

          {/* Esta Semana */}
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Esta Semana</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  +{stats.growthRate.weekly}
                </p>
              </div>
              {stats.growthRate.weekly > 0 ? (
                <ChevronUp className="h-6 w-6 text-green-600" />
              ) : (
                <ChevronDown className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">Nuevos miembros últimos 7 días</p>
          </div>

          {/* Este Mes */}
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Este Mes</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  +{stats.growthRate.monthly}
                </p>
              </div>
              {stats.growthRate.monthly > 0 ? (
                <ChevronUp className="h-6 w-6 text-green-600" />
              ) : (
                <ChevronDown className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">Nuevos miembros últimos 30 días</p>
          </div>
        </div>
      </div>

      {/* Análisis de Ramas */}
      {stats.branchStats.strongest && stats.branchStats.weakest && (
        <div className="rounded-lg bg-white p-6 shadow">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">Análisis de Ramas</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Rama Más Fuerte */}
            <div className="rounded-lg border-2 border-green-200 bg-green-50 p-4">
              <div className="mb-2 flex items-center gap-2">
                <div className="rounded-full bg-green-600 p-1">
                  <ChevronUp className="h-4 w-4 text-white" />
                </div>
                <h4 className="font-semibold text-green-900">Rama Más Fuerte</h4>
              </div>
              <p className="font-medium text-green-900">{stats.branchStats.strongest.fullName}</p>
              <p className="mt-1 text-sm text-green-700">
                {stats.branchStats.strongest.descendants} descendientes
              </p>
              <p className="mt-2 text-xs text-green-600">
                Esta rama tiene el mayor crecimiento genealógico
              </p>
            </div>

            {/* Rama Más Débil */}
            <div className="rounded-lg border-2 border-amber-200 bg-amber-50 p-4">
              <div className="mb-2 flex items-center gap-2">
                <div className="rounded-full bg-amber-600 p-1">
                  <ChevronDown className="h-4 w-4 text-white" />
                </div>
                <h4 className="font-semibold text-amber-900">Rama que Necesita Atención</h4>
              </div>
              <p className="font-medium text-amber-900">{stats.branchStats.weakest.fullName}</p>
              <p className="mt-1 text-sm text-amber-700">
                {stats.branchStats.weakest.descendants} descendientes
              </p>
              <p className="mt-2 text-xs text-amber-600">
                Considera apoyar el crecimiento de esta rama
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 p-6">
        <h3 className="mb-3 font-semibold text-purple-900">Insights Genealógicos</h3>
        <div className="space-y-2">
          {stats.directChildren === 0 && (
            <div className="flex items-start gap-2">
              <div className="mt-0.5 h-2 w-2 rounded-full bg-amber-500" />
              <p className="text-sm text-purple-800">
                Aún no has reclutado a nadie. Comparte tu enlace de invitación para comenzar tu red.
              </p>
            </div>
          )}

          {stats.directChildren > 0 && stats.directChildren < 5 && (
            <div className="flex items-start gap-2">
              <div className="mt-0.5 h-2 w-2 rounded-full bg-blue-500" />
              <p className="text-sm text-purple-800">
                Tienes {stats.directChildren} hijos directos. Considera alcanzar al menos 5 para
                maximizar el potencial de tu red.
              </p>
            </div>
          )}

          {stats.maxDepth < 3 && stats.totalDescendants > 0 && (
            <div className="flex items-start gap-2">
              <div className="mt-0.5 h-2 w-2 rounded-full bg-purple-500" />
              <p className="text-sm text-purple-800">
                Tu árbol tiene {stats.maxDepth} niveles. Anima a tus descendientes a reclutar para
                aumentar la profundidad.
              </p>
            </div>
          )}

          {stats.activeMembers > 0 && stats.totalDescendants > 0 && (
            <div className="flex items-start gap-2">
              <div className="mt-0.5 h-2 w-2 rounded-full bg-green-500" />
              <p className="text-sm text-purple-800">
                {((stats.activeMembers / stats.totalDescendants) * 100).toFixed(1)}% de tu red está
                activa. {stats.activeMembers / stats.totalDescendants < 0.5 ? 'Motiva a tus miembros inactivos.' : 'Excelente tasa de actividad.'}
              </p>
            </div>
          )}

          {stats.growthRate.weekly > 5 && (
            <div className="flex items-start gap-2">
              <div className="mt-0.5 h-2 w-2 rounded-full bg-green-500" />
              <p className="text-sm text-purple-800">
                Tu red está creciendo rápidamente con {stats.growthRate.weekly} nuevos miembros esta
                semana. ¡Sigue así!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
