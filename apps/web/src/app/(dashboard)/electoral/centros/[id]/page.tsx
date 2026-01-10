'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  useVotingCenter,
  useVotingCenterPosts,
  useVotingCenterWitnesses,
  useDeleteVotingCenter,
} from '@/hooks/useElectoral';
import {
  VOTING_CENTER_TYPE_LABELS,
  WITNESS_TYPE_LABELS,
  WITNESS_STATUS_LABELS,
  WITNESS_STATUS_COLORS,
} from '@/types/electoral';

export default function VotingCenterDetailPage() {
  const params = useParams();
  const router = useRouter();
  const centerId = params.id as string;

  const { data: center, isLoading: loadingCenter } = useVotingCenter(centerId);
  const { data: posts = [], isLoading: loadingPosts } = useVotingCenterPosts(centerId);
  const { data: witnesses = [], isLoading: loadingWitnesses } = useVotingCenterWitnesses(centerId);
  const deleteVotingCenterMutation = useDeleteVotingCenter();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    deleteVotingCenterMutation.mutate(centerId, {
      onSuccess: () => {
        router.push('/electoral/puestos');
      },
    });
  };

  // Calculate statistics
  const totalWitnesses = witnesses.length;
  const confirmedWitnesses = witnesses.filter((w) => w.status === 'CONFIRMADO').length;
  const pendingWitnesses = witnesses.filter((w) => w.status === 'PENDIENTE').length;
  const totalPosts = posts.length;
  const postsWithWitnesses = posts.filter((p) => (p._count?.witnesses || 0) > 0).length;
  const postsWithResults = posts.filter((p) => (p._count?.results || 0) > 0).length;
  const coveragePercent = totalPosts > 0 ? Math.round((postsWithWitnesses / totalPosts) * 100) : 0;
  const resultsPercent = totalPosts > 0 ? Math.round((postsWithResults / totalPosts) * 100) : 0;

  if (loadingCenter || loadingPosts || loadingWitnesses) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando centro de votación...</div>
      </div>
    );
  }

  if (!center) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Centro No Encontrado</h1>
          <p className="text-gray-600 mb-6">
            El centro de votación que buscas no existe o fue eliminado.
          </p>
          <Link
            href="/electoral/puestos"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
          >
            Volver a Puestos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link href="/electoral/puestos" className="text-blue-600 hover:underline mb-2 inline-block">
          ← Volver a Puestos
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{center.name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-gray-600">Código: {center.code}</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  center.type === 'URBANO'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                }`}
              >
                {VOTING_CENTER_TYPE_LABELS[center.type]}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/electoral/centros/${centerId}/editar`}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
            >
              Editar
            </Link>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm font-medium"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Total de Mesas</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalPosts}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Votantes Registrados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {center.totalVoters.toLocaleString()}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Cobertura de Testigos</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{coveragePercent}%</div>
          <div className="text-xs text-gray-500 mt-1">
            {postsWithWitnesses} de {totalPosts} mesas
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Resultados Reportados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{resultsPercent}%</div>
          <div className="text-xs text-gray-500 mt-1">
            {postsWithResults} de {totalPosts} mesas
          </div>
        </div>
      </div>

      {/* Center Information */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Información del Centro</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-500">Dirección</div>
            <div className="font-medium">{center.address}</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Municipio</div>
            <div className="font-medium">{center.municipality}</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Departamento</div>
            <div className="font-medium">{center.department}</div>
          </div>

          {center.latitude && center.longitude && (
            <div>
              <div className="text-sm text-gray-500">Coordenadas GPS</div>
              <div className="font-medium">
                {center.latitude.toFixed(6)}, {center.longitude.toFixed(6)}
              </div>
            </div>
          )}

          {center.territory && (
            <div>
              <div className="text-sm text-gray-500">Territorio Asignado</div>
              <div className="font-medium">{center.territory.name}</div>
            </div>
          )}
        </div>

        {center.latitude && center.longitude && (
          <div className="mt-4">
            <a
              href={`https://www.google.com/maps?q=${center.latitude},${center.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline text-sm"
            >
              Ver en Google Maps →
            </a>
          </div>
        )}
      </div>

      {/* Witnesses Summary */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            Testigos Asignados ({totalWitnesses})
          </h2>
          <Link
            href={`/electoral/testigos/asignar?centerId=${centerId}`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            + Asignar Testigo
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <div className="text-sm text-blue-700">Confirmados</div>
            <div className="text-2xl font-bold text-blue-900">{confirmedWitnesses}</div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
            <div className="text-sm text-yellow-700">Pendientes</div>
            <div className="text-2xl font-bold text-yellow-900">{pendingWitnesses}</div>
          </div>

          <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
            <div className="text-sm text-gray-700">Total</div>
            <div className="text-2xl font-bold text-gray-900">{totalWitnesses}</div>
          </div>
        </div>

        {witnesses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Nombre
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Tipo
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Mesa
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Estado
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Contacto
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {witnesses.slice(0, 10).map((witness) => (
                  <tr key={witness.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">
                        {witness.user?.firstName} {witness.user?.lastName}
                      </div>
                      <div className="text-sm text-gray-500">{witness.user?.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700">
                        {WITNESS_TYPE_LABELS[witness.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {witness.electoralPost ? (
                        <Link
                          href={`/electoral/puestos/${witness.electoralPost.id}`}
                          className="text-sm text-blue-600 hover:underline"
                        >
                          Mesa #{witness.electoralPost.postNumber}
                        </Link>
                      ) : (
                        <span className="text-sm text-gray-400">Sin asignar</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          WITNESS_STATUS_COLORS[witness.status]
                        }`}
                      >
                        {WITNESS_STATUS_LABELS[witness.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {witness.user?.phone || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {witnesses.length > 10 && (
              <div className="text-center py-3 text-sm text-gray-500">
                Mostrando 10 de {witnesses.length} testigos
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No hay testigos asignados a este centro
          </div>
        )}
      </div>

      {/* Electoral Posts */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Mesas de Votación ({totalPosts})</h2>
          <Link
            href={`/electoral/puestos/nuevo?votingCenterId=${centerId}`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            + Nueva Mesa
          </Link>
        </div>

        {posts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Mesa
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Votantes
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Testigos
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Resultados
                  </th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">Mesa #{post.postNumber}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{post.totalVoters}</td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700">{post._count?.witnesses || 0}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-700">{post._count?.results || 0}</span>
                        {(post._count?.results || 0) > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            ✓
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium">
                      <Link
                        href={`/electoral/puestos/${post.id}`}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        Ver
                      </Link>
                      <Link
                        href={`/electoral/puestos/${post.id}/editar`}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No hay mesas registradas en este centro
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Eliminar Centro de Votación</h3>
            <p className="text-gray-600 mb-6">
              ¿Estás seguro de que deseas eliminar este centro de votación? Esta acción no se puede
              deshacer y eliminará también todas las mesas y asignaciones asociadas.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteVotingCenterMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteVotingCenterMutation.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
