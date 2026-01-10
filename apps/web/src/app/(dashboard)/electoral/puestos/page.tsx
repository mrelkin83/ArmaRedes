'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useVotingCenters, useElectoralPosts } from '@/hooks/useElectoral';
import {
  VotingCenterType,
  VOTING_CENTER_TYPE_LABELS,
  VotingCenter,
  ElectoralPost,
} from '@/types/electoral';

export default function ElectoralPostsPage() {
  const [selectedType, setSelectedType] = useState<VotingCenterType | ''>('');
  const [selectedVotingCenterId, setSelectedVotingCenterId] = useState<string>('');

  // Fetch data
  const { data: votingCenters = [], isLoading: loadingCenters } = useVotingCenters(
    selectedType ? { type: selectedType } : undefined
  );
  const { data: allPosts = [], isLoading: loadingPosts } = useElectoralPosts();

  // Filter posts by selected voting center
  const filteredPosts = selectedVotingCenterId
    ? allPosts.filter((post) => post.votingCenterId === selectedVotingCenterId)
    : allPosts;

  // Calculate statistics
  const totalCenters = votingCenters.length;
  const totalPosts = filteredPosts.length;
  const totalVoters = filteredPosts.reduce((sum, post) => sum + post.totalVoters, 0);

  if (loadingCenters || loadingPosts) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando puestos de votación...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Puestos de Votación</h1>
        <p className="text-gray-600 mt-2">Gestiona centros y puestos electorales</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Centros de Votación</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalCenters}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Total de Mesas</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalPosts}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Total de Votantes</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {totalVoters.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Type Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Centro</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as VotingCenterType | '')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Todos los tipos</option>
              {Object.entries(VOTING_CENTER_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Voting Center Filter */}
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Centro de Votación
            </label>
            <select
              value={selectedVotingCenterId}
              onChange={(e) => setSelectedVotingCenterId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">Todos los centros</option>
              {votingCenters.map((center) => (
                <option key={center.id} value={center.id}>
                  {center.name} ({center.code})
                </option>
              ))}
            </select>
          </div>

          {/* Clear Filters */}
          {(selectedType || selectedVotingCenterId) && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setSelectedType('');
                  setSelectedVotingCenterId('');
                }}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Voting Centers List */}
      {!selectedVotingCenterId && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Centros de Votación</h2>
            <Link
              href="/electoral/centros/nuevo"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              + Nuevo Centro
            </Link>
          </div>

          {votingCenters.length === 0 ? (
            <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
              <div className="text-gray-500 mb-4">No hay centros de votación registrados</div>
              <Link
                href="/electoral/centros/nuevo"
                className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Crear Primer Centro
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {votingCenters.map((center) => (
                <VotingCenterCard key={center.id} center={center} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Electoral Posts List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            {selectedVotingCenterId ? 'Mesas del Centro Seleccionado' : 'Todas las Mesas'}
          </h2>
          {selectedVotingCenterId && (
            <Link
              href={`/electoral/puestos/nuevo?votingCenterId=${selectedVotingCenterId}`}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              + Nueva Mesa
            </Link>
          )}
        </div>

        {filteredPosts.length === 0 ? (
          <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
            <div className="text-gray-500">
              {selectedVotingCenterId
                ? 'No hay mesas registradas en este centro'
                : 'No hay mesas de votación registradas'}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mesa
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Centro
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Votantes
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Testigos
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Resultados
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPosts.map((post) => (
                  <ElectoralPostRow key={post.id} post={post} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// Voting Center Card Component
function VotingCenterCard({ center }: { center: VotingCenter }) {
  return (
    <Link
      href={`/electoral/centros/${center.id}`}
      className="bg-white p-6 rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-bold text-gray-900">{center.name}</h3>
          <div className="text-sm text-gray-500">Código: {center.code}</div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            center.type === VotingCenterType.URBANO
              ? 'bg-blue-100 text-blue-800'
              : 'bg-green-100 text-green-800'
          }`}
        >
          {VOTING_CENTER_TYPE_LABELS[center.type]}
        </span>
      </div>

      <div className="text-sm text-gray-600 mb-3">{center.address}</div>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <div className="text-gray-500">Mesas</div>
          <div className="font-medium">{center._count?.posts || 0}</div>
        </div>
        <div>
          <div className="text-gray-500">Votantes</div>
          <div className="font-medium">{center.totalVoters.toLocaleString()}</div>
        </div>
        <div>
          <div className="text-gray-500">Testigos</div>
          <div className="font-medium">{center._count?.witnesses || 0}</div>
        </div>
      </div>
    </Link>
  );
}

// Electoral Post Row Component
function ElectoralPostRow({ post }: { post: ElectoralPost }) {
  const votingCenterName = post.votingCenter?.name || 'N/A';

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="font-medium text-gray-900">Mesa #{post.postNumber}</div>
      </td>
      <td className="px-6 py-4">
        <div className="text-sm text-gray-900">{votingCenterName}</div>
        {post.votingCenter && (
          <div className="text-xs text-gray-500">{post.votingCenter.code}</div>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900">{post.totalVoters}</div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900">{post._count?.witnesses || 0}</div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <div className="text-sm text-gray-900">{post._count?.results || 0}</div>
          {(post._count?.results || 0) > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
              ✓
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <Link
          href={`/electoral/puestos/${post.id}`}
          className="text-blue-600 hover:text-blue-900 mr-4"
        >
          Ver
        </Link>
        <Link href={`/electoral/puestos/${post.id}/editar`} className="text-gray-600 hover:text-gray-900">
          Editar
        </Link>
      </td>
    </tr>
  );
}
