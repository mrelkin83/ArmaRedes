'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  useElectoralPost,
  useElectoralPostWitnesses,
  useElectoralPostResults,
  useDeleteElectoralPost,
} from '@/hooks/useElectoral';
import {
  WITNESS_TYPE_LABELS,
  WITNESS_STATUS_LABELS,
  WITNESS_STATUS_COLORS,
} from '@/types/electoral';

export default function ElectoralPostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.id as string;

  const { data: post, isLoading: loadingPost } = useElectoralPost(postId);
  const { data: witnesses = [], isLoading: loadingWitnesses } = useElectoralPostWitnesses(postId);
  const { data: results = [], isLoading: loadingResults } = useElectoralPostResults(postId);
  const deletePostMutation = useDeleteElectoralPost();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    deletePostMutation.mutate(postId, {
      onSuccess: () => {
        if (post?.votingCenter?.id) {
          router.push(`/electoral/centros/${post.votingCenter.id}`);
        } else {
          router.push('/electoral/puestos');
        }
      },
    });
  };

  // Calculate statistics
  const totalWitnesses = witnesses.length;
  const confirmedWitnesses = witnesses.filter((w) => w.status === 'CONFIRMADO').length;
  const hasResults = results.length > 0;
  const latestResult = results[0]; // Results are usually sorted by date DESC

  if (loadingPost || loadingWitnesses || loadingResults) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando puesto de votación...</div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Puesto No Encontrado</h1>
          <p className="text-gray-600 mb-6">
            El puesto de votación que buscas no existe o fue eliminado.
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
        <Link
          href={
            post.votingCenter
              ? `/electoral/centros/${post.votingCenter.id}`
              : '/electoral/puestos'
          }
          className="text-blue-600 hover:underline mb-2 inline-block"
        >
          ← Volver{post.votingCenter ? ` a ${post.votingCenter.name}` : ' a Puestos'}
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mesa #{post.postNumber}</h1>
            {post.votingCenter && (
              <div className="text-gray-600 mt-2">
                {post.votingCenter.name} - {post.votingCenter.code}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Link
              href={`/electoral/puestos/${postId}/editar`}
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
          <div className="text-sm text-gray-500">Votantes Registrados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{post.totalVoters}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Testigos Asignados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalWitnesses}</div>
          <div className="text-xs text-gray-500 mt-1">{confirmedWitnesses} confirmados</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Estado de Resultados</div>
          <div className="mt-1">
            {hasResults ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                ✓ Reportados
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                Pendiente
              </span>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Reportes de Resultados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{results.length}</div>
        </div>
      </div>

      {/* Post Information */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Información del Puesto</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-500">Número de Mesa</div>
            <div className="font-medium">{post.postNumber}</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Total de Votantes</div>
            <div className="font-medium">{post.totalVoters}</div>
          </div>

          {post.votingCenter && (
            <>
              <div>
                <div className="text-sm text-gray-500">Centro de Votación</div>
                <Link
                  href={`/electoral/centros/${post.votingCenter.id}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {post.votingCenter.name}
                </Link>
              </div>

              <div>
                <div className="text-sm text-gray-500">Dirección</div>
                <div className="font-medium">{post.votingCenter.address}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Latest Results */}
      {latestResult && (
        <div className="bg-green-50 border border-green-200 p-6 rounded-lg mb-6">
          <div className="flex items-start justify-between mb-4">
            <h2 className="text-xl font-bold text-green-900">Últimos Resultados Reportados</h2>
            <Link
              href={`/electoral/resultados/${latestResult.id}`}
              className="text-sm text-green-700 hover:text-green-900 font-medium"
            >
              Ver detalles →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <div className="text-sm text-green-700">Total de Votos</div>
              <div className="text-2xl font-bold text-green-900">{latestResult.totalVotes}</div>
            </div>

            <div>
              <div className="text-sm text-green-700">Votos en Blanco</div>
              <div className="text-2xl font-bold text-green-900">{latestResult.blankVotes}</div>
            </div>

            <div>
              <div className="text-sm text-green-700">Votos Nulos</div>
              <div className="text-2xl font-bold text-green-900">{latestResult.nullVotes}</div>
            </div>

            <div>
              <div className="text-sm text-green-700">Fotos E-14</div>
              <div className="text-2xl font-bold text-green-900">
                {latestResult.e14Photos?.length || 0}
              </div>
            </div>
          </div>

          <div className="text-sm text-green-700">
            Reportado por: {latestResult.reportedByUser?.firstName}{' '}
            {latestResult.reportedByUser?.lastName}
            {latestResult.createdAt && (
              <span className="ml-2">
                el {format(new Date(latestResult.createdAt), "dd 'de' MMMM 'a las' HH:mm", { locale: es })}
              </span>
            )}
          </div>

          {latestResult.verifiedAt && (
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-600 text-white">
                ✓ Verificado
              </span>
              <span className="text-sm text-green-700">
                el {format(new Date(latestResult.verifiedAt), "dd 'de' MMMM 'a las' HH:mm", { locale: es })}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Witnesses */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            Testigos Asignados ({totalWitnesses})
          </h2>
          <Link
            href={`/electoral/testigos/asignar?postId=${postId}`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            + Asignar Testigo
          </Link>
        </div>

        {witnesses.length > 0 ? (
          <div className="space-y-3">
            {witnesses.map((witness) => (
              <div
                key={witness.id}
                className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="font-medium text-gray-900">
                        {witness.user?.firstName} {witness.user?.lastName}
                      </div>
                      <span className="text-sm text-gray-500">
                        {WITNESS_TYPE_LABELS[witness.type]}
                      </span>
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          WITNESS_STATUS_COLORS[witness.status]
                        }`}
                      >
                        {WITNESS_STATUS_LABELS[witness.status]}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600">
                      <div>Email: {witness.user?.email}</div>
                      <div>Teléfono: {witness.user?.phone || 'N/A'}</div>
                      {witness.emergencyPhone && (
                        <div>Emergencia: {witness.emergencyPhone}</div>
                      )}
                    </div>

                    {witness.notes && (
                      <div className="mt-2 text-sm text-gray-600">
                        <span className="font-medium">Notas:</span> {witness.notes}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 ml-4">
                    <Link
                      href={`/electoral/testigos/${witness.id}`}
                      className="text-sm text-blue-600 hover:text-blue-900"
                    >
                      Ver
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No hay testigos asignados a esta mesa
          </div>
        )}
      </div>

      {/* Results History */}
      {results.length > 0 && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Historial de Resultados ({results.length})
          </h2>

          <div className="space-y-3">
            {results.map((result, index) => (
              <div key={result.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-medium text-gray-900">
                      Reporte #{results.length - index}
                    </div>
                    <div className="text-sm text-gray-600">
                      Por: {result.reportedByUser?.firstName} {result.reportedByUser?.lastName}
                    </div>
                    {result.createdAt && (
                      <div className="text-sm text-gray-500">
                        {format(new Date(result.createdAt), "dd 'de' MMMM 'a las' HH:mm", {
                          locale: es,
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {result.verifiedAt && (
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                        ✓ Verificado
                      </span>
                    )}
                    <Link
                      href={`/electoral/resultados/${result.id}`}
                      className="text-sm text-blue-600 hover:text-blue-900"
                    >
                      Ver detalles
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">Total:</span>{' '}
                    <span className="font-medium">{result.totalVotes}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Blanco:</span>{' '}
                    <span className="font-medium">{result.blankVotes}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Nulos:</span>{' '}
                    <span className="font-medium">{result.nullVotes}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Fotos:</span>{' '}
                    <span className="font-medium">{result.e14Photos?.length || 0}</span>
                  </div>
                </div>

                {result.notes && (
                  <div className="mt-2 text-sm text-gray-600">
                    <span className="font-medium">Notas:</span> {result.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Eliminar Puesto de Votación</h3>
            <p className="text-gray-600 mb-6">
              ¿Estás seguro de que deseas eliminar esta mesa de votación? Esta acción no se puede
              deshacer y eliminará también todas las asignaciones de testigos y resultados
              asociados.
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
                disabled={deletePostMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deletePostMutation.isPending ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
