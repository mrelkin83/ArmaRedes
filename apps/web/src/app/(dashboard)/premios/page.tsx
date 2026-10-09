'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { rewardsApi } from '@/lib/api-extended';
import { useAuthStore } from '@/store/authStore';

export default function PremiosPage() {
  const { user } = useAuthStore();
  const campaignId = user?.campaignId;
  const [selectedType, setSelectedType] = useState<string | undefined>();
  const [rewardToClaim, setRewardToClaim] = useState<any | null>(null);
  const queryClient = useQueryClient();

  // El botón "Canjear" sólo escribía en consola: ahora ejecuta el canje real.
  const claimMutation = useMutation({
    mutationFn: (rewardId: string) =>
      rewardsApi.claimReward(campaignId!, rewardId),
    onSuccess: () => {
      toast.success('Premio canjeado. Queda pendiente de aprobación.');
      setRewardToClaim(null);
      queryClient.invalidateQueries({ queryKey: ['rewards', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['my-claims', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['rewards-stats', campaignId] });
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ?? 'No se pudo canjear el premio',
      );
    },
  });

  // Fetch rewards
  const { data: rewards, isLoading } = useQuery({
    queryKey: ['rewards', campaignId, selectedType],
    queryFn: () => rewardsApi.getAll(campaignId!, selectedType, true),
    enabled: !!campaignId,
  });

  // Fetch my claims
  const { data: myClaims } = useQuery({
    queryKey: ['my-claims', campaignId],
    queryFn: () => rewardsApi.getClaims(campaignId!),
    enabled: !!campaignId,
  });

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['rewards-stats', campaignId],
    queryFn: () => rewardsApi.getStats(campaignId!),
    enabled: !!campaignId,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-200 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Premios</h1>
        <p className="text-gray-600">Canjea tus puntos por increíbles premios</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Premios Disponibles</p>
            <p className="text-2xl font-bold">{stats.totalRewards}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Premios Canjeados</p>
            <p className="text-2xl font-bold">{stats.totalClaims}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Pendientes</p>
            <p className="text-2xl font-bold">{stats.pendingClaims}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Puntos Totales</p>
            <p className="text-2xl font-bold">{stats.totalPointsClaimed?.toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        <button
          onClick={() => setSelectedType(undefined)}
          className={`px-4 py-2 rounded ${
            !selectedType ? 'bg-blue-600 text-white' : 'bg-gray-200'
          }`}
        >
          Todos
        </button>
        <button
          onClick={() => setSelectedType('BADGE')}
          className={`px-4 py-2 rounded ${
            selectedType === 'BADGE' ? 'bg-blue-600 text-white' : 'bg-gray-200'
          }`}
        >
          Insignias
        </button>
        <button
          onClick={() => setSelectedType('PRIZE')}
          className={`px-4 py-2 rounded ${
            selectedType === 'PRIZE' ? 'bg-blue-600 text-white' : 'bg-gray-200'
          }`}
        >
          Premios Físicos
        </button>
        <button
          onClick={() => setSelectedType('RECOGNITION')}
          className={`px-4 py-2 rounded ${
            selectedType === 'RECOGNITION' ? 'bg-blue-600 text-white' : 'bg-gray-200'
          }`}
        >
          Reconocimientos
        </button>
      </div>

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {rewards?.map((reward: any) => (
          <div key={reward.id} className="bg-white rounded-lg shadow overflow-hidden">
            {reward.image && (
              <img
                src={reward.image}
                alt={reward.name}
                className="w-full h-48 object-cover"
              />
            )}
            <div className="p-4">
              <h3 className="font-bold text-lg">{reward.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{reward.description}</p>
              <div className="mt-4 flex justify-between items-center">
                <span className="text-lg font-bold text-blue-600">
                  {reward.pointsCost} pts
                </span>
                {reward.inventory !== null && (
                  <span className="text-sm text-gray-500">
                    Stock: {reward.inventory}
                  </span>
                )}
              </div>
              <button
                onClick={() => setRewardToClaim(reward)}
                disabled={
                  !reward.isActive ||
                  reward.inventory === 0 ||
                  claimMutation.isPending
                }
                className="w-full mt-4 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {reward.inventory === 0 ? 'Agotado' : 'Canjear'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* My Claims Section */}
      {myClaims && myClaims.length > 0 && (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4">Mis Canjes</h2>
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Premio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {myClaims.map((claim: any) => (
                  <tr key={claim.id}>
                    {/* El backend devuelve el nombre aplanado como rewardName */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {claim.rewardName ?? claim.reward?.name ?? '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs rounded ${
                          claim.status === 'DELIVERED'
                            ? 'bg-green-100 text-green-800'
                            : claim.status === 'APPROVED'
                            ? 'bg-blue-100 text-blue-800'
                            : claim.status === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {claim.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(claim.claimedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmación de canje */}
      {rewardToClaim && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-canje"
        >
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h2 id="titulo-canje" className="text-xl font-bold">
              Confirmar canje
            </h2>
            <p className="mt-2 text-gray-600">
              Vas a canjear <strong>{rewardToClaim.name}</strong>
              {rewardToClaim.pointsCost
                ? ` por ${rewardToClaim.pointsCost} puntos.`
                : '.'}{' '}
              Esta acción descuenta los puntos de tu cuenta.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRewardToClaim(null)}
                disabled={claimMutation.isPending}
                className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => claimMutation.mutate(rewardToClaim.id)}
                disabled={claimMutation.isPending}
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:bg-gray-300"
              >
                {claimMutation.isPending ? 'Canjeando…' : 'Confirmar canje'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
