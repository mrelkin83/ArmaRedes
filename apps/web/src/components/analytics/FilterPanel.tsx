'use client';

import { useState } from 'react';
import { Calendar, MapPin, Users, X } from 'lucide-react';

export interface AnalyticsFilters {
  dateFrom?: string;
  dateTo?: string;
  territoryId?: string;
  role?: string;
}

interface Territory {
  id: string;
  name: string;
  type: string;
}

interface FilterPanelProps {
  filters: AnalyticsFilters;
  onFiltersChange: (filters: AnalyticsFilters) => void;
  territories?: Territory[];
  showTerritoryFilter?: boolean;
  showRoleFilter?: boolean;
}

const ROLES = [
  { value: 'ACTIVISTA', label: 'Activista' },
  { value: 'COORDINADOR', label: 'Coordinador' },
  { value: 'LIDER_NODO', label: 'Líder de Nodo' },
  { value: 'COMANDO_CENTRAL', label: 'Comando Central' },
  { value: 'TESTIGO_ELECTORAL', label: 'Testigo Electoral' },
  { value: 'AUDITOR', label: 'Auditor' },
  { value: 'CAMPAIGN_ADMIN', label: 'Admin de Campaña' },
];

export function FilterPanel({
  filters,
  onFiltersChange,
  territories = [],
  showTerritoryFilter = true,
  showRoleFilter = true,
}: FilterPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleFilterChange = (key: keyof AnalyticsFilters, value: string | undefined) => {
    onFiltersChange({
      ...filters,
      [key]: value || undefined,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined && v !== '');
  const activeFilterCount = Object.values(filters).filter(v => v !== undefined && v !== '').length;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-gray-900">Filtros</h3>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"
            >
              <X className="h-3 w-3" />
              Limpiar
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            {isExpanded ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Date From */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Fecha desde
            </label>
            <input
              type="date"
              value={filters.dateFrom || ''}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Fecha hasta
            </label>
            <input
              type="date"
              value={filters.dateTo || ''}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Territory Filter */}
          {showTerritoryFilter && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Territorio
              </label>
              <select
                value={filters.territoryId || ''}
                onChange={(e) => handleFilterChange('territoryId', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Todos los territorios</option>
                {territories.map((territory) => (
                  <option key={territory.id} value={territory.id}>
                    {territory.name} ({territory.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Role Filter */}
          {showRoleFilter && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1">
                <Users className="h-3 w-3" />
                Rol
              </label>
              <select
                value={filters.role || ''}
                onChange={(e) => handleFilterChange('role', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Todos los roles</option>
                {ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Active Filters Display */}
      {!isExpanded && hasActiveFilters && (
        <div className="flex flex-wrap gap-2">
          {filters.dateFrom && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
              <Calendar className="h-3 w-3" />
              Desde: {new Date(filters.dateFrom).toLocaleDateString()}
            </span>
          )}
          {filters.dateTo && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
              <Calendar className="h-3 w-3" />
              Hasta: {new Date(filters.dateTo).toLocaleDateString()}
            </span>
          )}
          {filters.territoryId && territories.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
              <MapPin className="h-3 w-3" />
              {territories.find(t => t.id === filters.territoryId)?.name || 'Territorio seleccionado'}
            </span>
          )}
          {filters.role && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
              <Users className="h-3 w-3" />
              {ROLES.find(r => r.value === filters.role)?.label || filters.role}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
