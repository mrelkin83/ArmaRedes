'use client';

import Link from 'next/link';
import {
  useVotingCenters,
  useElectoralPosts,
  useWitnesses,
  useElectoralResults,
  useMyWitnessAssignment,
} from '@/hooks/useElectoral';
import {
  WITNESS_STATUS_LABELS,
  WITNESS_STATUS_COLORS,
  VOTING_CENTER_TYPE_LABELS,
} from '@/types/electoral';

export default function ElectoralPage() {
  // Fetch data
  const { data: votingCenters = [], isLoading: loadingCenters } = useVotingCenters();
  const { data: posts = [], isLoading: loadingPosts } = useElectoralPosts();
  const { data: witnesses = [], isLoading: loadingWitnesses } = useWitnesses();
  const { data: results = [], isLoading: loadingResults } = useElectoralResults();
  const { data: myAssignment } = useMyWitnessAssignment();

  const isLoading = loadingCenters || loadingPosts || loadingWitnesses || loadingResults;

  // Calculate statistics
  const totalCenters = votingCenters.length;
  const totalPosts = posts.length;
  const totalWitnesses = witnesses.length;
  const confirmedWitnesses = witnesses.filter((w) => w.status === 'CONFIRMADO').length;
  const postsWithResults = new Set(results.map((r) => r.electoralPostId)).size;
  const coveragePercent = totalPosts > 0 ? Math.round((postsWithResults / totalPosts) * 100) : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando módulo electoral...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Módulo Electoral</h1>
        <p className="text-gray-600 mt-2">
          Gestión integral de centros de votación, testigos y resultados
        </p>
      </div>

      {/* My Assignment (if exists) */}
      {myAssignment && (
        <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold text-blue-900 mb-2">Mi Asignación como Testigo</h2>
              <div className="text-blue-800">
                <div className="font-medium">{myAssignment.votingCenter?.name}</div>
                {myAssignment.electoralPost && (
                  <div className="text-sm">Mesa #{myAssignment.electoralPost.postNumber}</div>
                )}
                <div className="mt-2">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                      WITNESS_STATUS_COLORS[myAssignment.status]
                    }`}
                  >
                    {WITNESS_STATUS_LABELS[myAssignment.status]}
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/electoral/testigos/check-in"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              Ir a Check-In
            </Link>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Centros de Votación</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalCenters}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Mesas de Votación</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{totalPosts}</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Testigos Confirmados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{confirmedWitnesses}</div>
          <div className="text-xs text-gray-500 mt-1">{totalWitnesses} total</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Cobertura de Resultados</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{coveragePercent}%</div>
          <div className="text-xs text-gray-500 mt-1">
            {postsWithResults} de {totalPosts} mesas
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Centers and Posts */}
        <Link
          href="/electoral/puestos"
          className="bg-white p-6 rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all"
        >
          <div className="text-2xl mb-2">🗳️</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Centros y Mesas</h3>
          <p className="text-sm text-gray-600 mb-3">
            Gestiona centros de votación y mesas electorales
          </p>
          <div className="text-sm text-blue-600 font-medium">
            {totalCenters} centros · {totalPosts} mesas →
          </div>
        </Link>

        {/* Check-In */}
        <Link
          href="/electoral/testigos/check-in"
          className="bg-white p-6 rounded-lg border border-gray-200 hover:border-green-500 hover:shadow-md transition-all"
        >
          <div className="text-2xl mb-2">📍</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Check-In Testigos</h3>
          <p className="text-sm text-gray-600 mb-3">
            Registra tu entrada y salida del puesto electoral
          </p>
          <div className="text-sm text-green-600 font-medium">
            Registrar check-in →
          </div>
        </Link>

        {/* Results */}
        <Link
          href="/electoral/resultados"
          className="bg-white p-6 rounded-lg border border-gray-200 hover:border-purple-500 hover:shadow-md transition-all"
        >
          <div className="text-2xl mb-2">📊</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Resultados</h3>
          <p className="text-sm text-gray-600 mb-3">
            Consulta resultados y estadísticas consolidadas
          </p>
          <div className="text-sm text-purple-600 font-medium">
            {coveragePercent}% cobertura →
          </div>
        </Link>

        {/* Report Results */}
        <Link
          href="/electoral/resultados/reportar"
          className="bg-green-50 p-6 rounded-lg border-2 border-green-200 hover:border-green-400 hover:shadow-md transition-all"
        >
          <div className="text-2xl mb-2">📝</div>
          <h3 className="text-lg font-bold text-green-900 mb-1">Reportar Resultados</h3>
          <p className="text-sm text-green-700 mb-3">
            Sube los resultados de tu mesa con fotos del E-14
          </p>
          <div className="text-sm text-green-700 font-medium">
            Reportar ahora →
          </div>
        </Link>

        {/* Witnesses */}
        <Link
          href="/electoral/puestos"
          className="bg-white p-6 rounded-lg border border-gray-200 hover:border-indigo-500 hover:shadow-md transition-all"
        >
          <div className="text-2xl mb-2">👥</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Testigos</h3>
          <p className="text-sm text-gray-600 mb-3">
            Gestiona asignaciones de testigos electorales
          </p>
          <div className="text-sm text-indigo-600 font-medium">
            {confirmedWitnesses} confirmados →
          </div>
        </Link>

        {/* PWA Install Reminder */}
        <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
          <div className="text-2xl mb-2">📱</div>
          <h3 className="text-lg font-bold text-blue-900 mb-1">Modo Offline</h3>
          <p className="text-sm text-blue-700 mb-3">
            Esta app funciona sin conexión. Instálala en tu dispositivo.
          </p>
          <div className="text-sm text-blue-700 font-medium">
            Funciona sin internet ✓
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {results.length > 0 && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Resultados Recientes</h2>

          <div className="space-y-3">
            {results.slice(0, 5).map((result) => (
              <Link
                key={result.id}
                href={`/electoral/resultados/${result.id}`}
                className="block border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">
                      Mesa #{result.electoralPost?.postNumber}
                    </div>
                    <div className="text-sm text-gray-600">
                      {result.totalVotes} votos · Por {result.reportedByUser?.firstName}{' '}
                      {result.reportedByUser?.lastName}
                    </div>
                  </div>
                  <div>
                    {result.verifiedAt ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        ✓ Verificado
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        Pendiente
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <Link
            href="/electoral/resultados"
            className="block text-center mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Ver todos los resultados →
          </Link>
        </div>
      )}
    </div>
  );
}
