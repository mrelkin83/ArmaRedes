'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useElectoralResults, useElectoralPosts } from '@/hooks/useElectoral';

export default function ElectoralResultsPage() {
  const [showOnlyVerified, setShowOnlyVerified] = useState(false);

  const { data: allResults = [], isLoading: loadingResults } = useElectoralResults();
  const { data: allPosts = [], isLoading: loadingPosts } = useElectoralPosts();

  // Filter results
  const results = showOnlyVerified
    ? allResults.filter((r) => r.verifiedAt)
    : allResults;

  // Calculate aggregated statistics
  const totalPosts = allPosts.length;
  const postsWithResults = new Set(allResults.map((r) => r.electoralPostId)).size;
  const coveragePercent = totalPosts > 0 ? Math.round((postsWithResults / totalPosts) * 100) : 0;

  const totalVotes = allResults.reduce((sum, r) => sum + r.totalVotes, 0);
  const totalBlankVotes = allResults.reduce((sum, r) => sum + r.blankVotes, 0);
  const totalNullVotes = allResults.reduce((sum, r) => sum + r.nullVotes, 0);
  const verifiedResults = allResults.filter((r) => r.verifiedAt).length;
  const pendingVerification = allResults.length - verifiedResults;

  // Aggregate candidate votes from all results
  const candidateVotesMap = new Map<string, { name: string; votes: number }>();

  allResults.forEach((result) => {
    Object.entries(result.results).forEach(([candidateId, votes]) => {
      const current = candidateVotesMap.get(candidateId) || {
        name: `Candidato ${candidateId}`,
        votes: 0,
      };
      candidateVotesMap.set(candidateId, {
        ...current,
        votes: current.votes + (votes as number),
      });
    });
  });

  const candidateVotes = Array.from(candidateVotesMap.entries())
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => b.votes - a.votes);

  // Calculate percentages
  const validVotes = totalVotes - totalBlankVotes - totalNullVotes;
  const blankPercent = totalVotes > 0 ? ((totalBlankVotes / totalVotes) * 100).toFixed(2) : '0';
  const nullPercent = totalVotes > 0 ? ((totalNullVotes / totalVotes) * 100).toFixed(2) : '0';

  if (loadingResults || loadingPosts) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando resultados...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Resultados Electorales</h1>
            <p className="text-gray-600 mt-2">Dashboard consolidado de resultados</p>
          </div>
          <Link
            href="/electoral/resultados/reportar"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            + Reportar Resultados
          </Link>
        </div>
      </div>

      {/* Coverage Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Cobertura de Mesas</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{coveragePercent}%</div>
          <div className="text-xs text-gray-500 mt-1">
            {postsWithResults} de {totalPosts} mesas
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Total de Votos</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {totalVotes.toLocaleString()}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Resultados Verificados</div>
          <div className="text-3xl font-bold text-green-900 mt-1">{verifiedResults}</div>
          <div className="text-xs text-gray-500 mt-1">{allResults.length} reportes totales</div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-500">Pendientes de Verificar</div>
          <div className="text-3xl font-bold text-yellow-900 mt-1">{pendingVerification}</div>
        </div>
      </div>

      {/* Candidate Results */}
      {candidateVotes.length > 0 && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Resultados por Candidato</h2>

          <div className="space-y-4">
            {candidateVotes.map((candidate, index) => {
              const percentage = validVotes > 0 ? ((candidate.votes / validVotes) * 100).toFixed(2) : '0';

              return (
                <div key={candidate.id}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 text-blue-800 rounded-full flex items-center justify-center font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{candidate.name}</div>
                        <div className="text-sm text-gray-500">
                          {candidate.votes.toLocaleString()} votos
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-gray-900">{percentage}%</div>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Blank and Null Votes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Votos en Blanco</h3>
          <div className="flex items-end gap-3">
            <div className="text-3xl font-bold text-gray-900">
              {totalBlankVotes.toLocaleString()}
            </div>
            <div className="text-lg text-gray-600 mb-1">{blankPercent}% del total</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Votos Nulos</h3>
          <div className="flex items-end gap-3">
            <div className="text-3xl font-bold text-gray-900">
              {totalNullVotes.toLocaleString()}
            </div>
            <div className="text-lg text-gray-600 mb-1">{nullPercent}% del total</div>
          </div>
        </div>
      </div>

      {/* Results List */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            Reportes de Resultados ({results.length})
          </h2>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyVerified}
              onChange={(e) => setShowOnlyVerified(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Solo verificados</span>
          </label>
        </div>

        {results.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Mesa
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Total Votos
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Blanco
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Nulos
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Reportado Por
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Estado
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {results.map((result) => (
                  <tr key={result.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      {result.electoralPost ? (
                        <Link
                          href={`/electoral/puestos/${result.electoralPost.id}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          Mesa #{result.electoralPost.postNumber}
                        </Link>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {result.totalVotes.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{result.blankVotes}</td>
                    <td className="px-4 py-3 text-gray-700">{result.nullVotes}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">
                        {result.reportedByUser?.firstName} {result.reportedByUser?.lastName}
                      </div>
                      <div className="text-xs text-gray-500">{result.reportedByUser?.email}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {result.createdAt &&
                        format(new Date(result.createdAt), 'dd/MM/yy HH:mm', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      {result.verifiedAt ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          ✓ Verificado
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium">
                      <Link
                        href={`/electoral/resultados/${result.id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            {showOnlyVerified
              ? 'No hay resultados verificados'
              : 'No hay resultados reportados todavía'}
          </div>
        )}
      </div>
    </div>
  );
}
