'use client';

import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { electoralApi } from '@/lib/api/electoral';
import { CentroForm } from '@/components/electoral/CentroForm';

export default function EditarCentroPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const centroId = params.id;

  // Cargar datos del centro
  const { data: centro, isLoading } = useQuery({
    queryKey: ['electoral', 'centro', centroId],
    queryFn: () => electoralApi.votingCenters.getById(centroId),
    enabled: !!user?.campaignId && !!centroId,
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => electoralApi.votingCenters.update(centroId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['electoral', 'centros'] });
      queryClient.invalidateQueries({ queryKey: ['electoral', 'centro', centroId] });
      router.push(`/electoral/centros/${centroId}`);
    },
    onError: (error: any) => {
      console.error('Error updating centro:', error);
      alert('Error al actualizar el centro. Por favor intente de nuevo.');
    }
  });

  const handleSubmit = async (data: any) => {
    await updateMutation.mutateAsync(data);
  };

  const handleCancel = () => {
    router.push(`/electoral/centros/${centroId}`);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!centro) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">Centro de votación no encontrado</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-blue-600 hover:text-blue-800 mb-4 inline-flex items-center"
          >
            ← Volver
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Editar Centro de Votación</h1>
          <p className="mt-2 text-gray-600">
            Actualizando: {centro.name}
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <CentroForm
            campaignId={user?.campaignId || ''}
            initialData={centro}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </div>
      </div>
    </div>
  );
}
