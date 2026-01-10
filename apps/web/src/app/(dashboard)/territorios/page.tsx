'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { territoriesApi } from '@/lib/api';
import {
  Download,
  MapPin,
  Search,
  Plus,
  Edit,
  Trash2,
  TreeDeciduous,
  Map,
} from 'lucide-react';
import { toast } from 'sonner';
import TerritoryFormModal from '@/components/territories/TerritoryFormModal';
import TerritoryTreeView from '@/components/territories/TerritoryTreeView';
import TerritoryMap from '@/components/territories/TerritoryMap';

export default function TerritoriesPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingTerritory, setEditingTerritory] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'table' | 'tree' | 'map'>('table');
  const [selectedTerritory, setSelectedTerritory] = useState<any>(null);

  // Fetch territories
  const { data: territories, isLoading } = useQuery({
    queryKey: ['territories', user?.campaignId, search, typeFilter],
    queryFn: () =>
      territoriesApi.getAll(user!.campaignId!, {
        search: search || undefined,
        type: typeFilter || undefined,
      }),
    enabled: !!user?.campaignId,
  });

  // Import Colombia data mutation
  const importMutation = useMutation({
    mutationFn: () => territoriesApi.importColombia(user!.campaignId!),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['territories'] });
      toast.success(
        `Importación exitosa: ${data.departmentsCreated} departamentos y ${data.municipalitiesCreated} municipios`,
      );
    },
    onError: () => {
      toast.error('Error al importar territorios de Colombia');
    },
  });

  // Delete territory mutation
  const deleteMutation = useMutation({
    mutationFn: (territoryId: string) =>
      territoriesApi.delete(user!.campaignId!, territoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['territories'] });
      toast.success('Territorio eliminado correctamente');
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Error al eliminar territorio',
      );
    },
  });

  // Get import stats
  const { data: importStats } = useQuery({
    queryKey: ['territories-stats', user?.campaignId],
    queryFn: () => territoriesApi.getImportStats(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  const handleImport = () => {
    if (
      confirm(
        '¿Desea importar todos los departamentos y municipios de Colombia? Esto puede tomar algunos minutos.',
      )
    ) {
      importMutation.mutate();
    }
  };

  const handleEdit = (territory: any) => {
    setEditingTerritory(territory);
    setShowFormModal(true);
  };

  const handleDelete = (territory: any) => {
    if (territory._count?.children || territory._count?.users) {
      toast.error('No se puede eliminar un territorio con hijos o usuarios asignados');
      return;
    }

    if (confirm(`¿Está seguro de eliminar el territorio "${territory.name}"?`)) {
      deleteMutation.mutate(territory.id);
    }
  };

  const handleFormClose = () => {
    setShowFormModal(false);
    setEditingTerritory(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    queryClient.invalidateQueries({ queryKey: ['territories'] });
  };

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Territorios</h1>
          <p className="mt-2 text-gray-600">
            Gestiona la división territorial de tu campaña
          </p>
        </div>
        <div className="flex gap-3">
          <div className="flex gap-2 rounded-lg border border-gray-300 bg-white p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
                viewMode === 'table'
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Tabla
            </button>
            <button
              onClick={() => setViewMode('tree')}
              className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
                viewMode === 'tree'
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <TreeDeciduous className="h-4 w-4" />
              Árbol
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm ${
                viewMode === 'map'
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Map className="h-4 w-4" />
              Mapa
            </button>
          </div>
          <button
            onClick={handleImport}
            disabled={importMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Download className="h-5 w-5" />
            {importMutation.isPending ? 'Importando...' : 'Importar Colombia'}
          </button>
          <button
            onClick={() => setShowFormModal(true)}
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
          >
            <Plus className="h-5 w-5" />
            Nuevo Territorio
          </button>
        </div>
      </div>

      {/* Import Stats */}
      {importStats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <StatCard
            title="Departamentos"
            value={importStats.departamentos || 0}
            color="blue"
          />
          <StatCard
            title="Municipios"
            value={importStats.municipios || 0}
            color="green"
          />
          <StatCard title="Comunas" value={importStats.comunas || 0} color="purple" />
          <StatCard title="Barrios" value={importStats.barrios || 0} color="yellow" />
        </div>
      )}

      {/* Filters */}
      <div className="rounded-lg bg-white p-4 shadow">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar territorio por nombre o código..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Todos los tipos</option>
              <option value="DEPARTAMENTO">Departamentos</option>
              <option value="MUNICIPIO">Municipios</option>
              <option value="COMUNA">Comunas</option>
              <option value="BARRIO">Barrios</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content: Map, Tree View or Table */}
      {viewMode === 'map' ? (
        <div className="space-y-4">
          <TerritoryMap
            territories={territories || []}
            selectedTerritory={selectedTerritory}
            onTerritoryClick={setSelectedTerritory}
            height="600px"
          />
          {selectedTerritory && (
            <div className="rounded-lg bg-white p-6 shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedTerritory.name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Código: {selectedTerritory.code}
                  </p>
                  {selectedTerritory.parent && (
                    <p className="mt-1 text-sm text-gray-600">
                      {selectedTerritory.parent.name}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(selectedTerritory)}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setSelectedTerritory(null)}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
              {selectedTerritory.metadata && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {selectedTerritory.metadata.population && (
                    <div>
                      <p className="text-sm font-medium text-gray-500">Población</p>
                      <p className="mt-1 text-lg font-semibold text-gray-900">
                        {selectedTerritory.metadata.population.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {selectedTerritory.metadata.surface && (
                    <div>
                      <p className="text-sm font-medium text-gray-500">Superficie</p>
                      <p className="mt-1 text-lg font-semibold text-gray-900">
                        {selectedTerritory.metadata.surface.toLocaleString()} km²
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : viewMode === 'tree' ? (
        <TerritoryTreeView
          campaignId={user!.campaignId!}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Territorio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Código
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Padre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Hijos
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    Usuarios
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      Cargando territorios...
                    </td>
                  </tr>
                ) : territories?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center">
                      <MapPin className="mx-auto h-12 w-12 text-gray-400" />
                      <p className="mt-2 text-sm text-gray-500">
                        No se encontraron territorios
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Haz clic en &quot;Importar Colombia&quot; para cargar datos
                      </p>
                    </td>
                  </tr>
                ) : (
                  territories?.map((territory: any) => (
                    <tr key={territory.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center">
                          <MapPin className="mr-2 h-5 w-5 text-blue-500" />
                          <div className="font-medium text-gray-900">{territory.name}</div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="font-mono text-sm text-gray-600">
                          {territory.code}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <TypeBadge type={territory.type} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {territory.parent?.name || '-'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        {territory._count?.children || 0}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        {territory._count?.users || 0}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(territory)}
                            className="text-primary-600 hover:text-primary-900"
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(territory)}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50"
                            title="Eliminar"
                            disabled={
                              (territory._count?.children || 0) > 0 ||
                              (territory._count?.users || 0) > 0
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showFormModal && (
        <TerritoryFormModal
          campaignId={user!.campaignId!}
          territory={editingTerritory}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  color: 'blue' | 'green' | 'purple' | 'yellow';
}

function StatCard({ title, value, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className={`mt-2 text-3xl font-bold ${colorClasses[color]}`}>{value}</p>
    </div>
  );
}

function TypeBadge({ type }: { type: string }) {
  const typeConfig = {
    DEPARTAMENTO: { label: 'Departamento', className: 'bg-blue-100 text-blue-800' },
    MUNICIPIO: { label: 'Municipio', className: 'bg-green-100 text-green-800' },
    COMUNA: { label: 'Comuna', className: 'bg-purple-100 text-purple-800' },
    BARRIO: { label: 'Barrio', className: 'bg-yellow-100 text-yellow-800' },
  };

  const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.DEPARTAMENTO;

  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
