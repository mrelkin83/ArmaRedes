'use client';

import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { electoralApi } from '@/lib/api/electoral';
import { CentroForm } from '@/components/electoral/CentroForm';

export default function NuevoCentroPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: any) => electoralApi.votingCenters.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['electoral', 'centros'] });
      router.push('/electoral/centros');
    },
    onError: (error: any) => {
      console.error('Error creating centro:', error);
      alert('Error al crear el centro de votación. Por favor intente de nuevo.');
    }
  });

  const handleSubmit = async (data: any) => {
    await createMutation.mutateAsync(data);
  };

  const handleCancel = () => {
    router.push('/electoral/centros');
  };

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
          <h1 className="text-3xl font-bold text-gray-900">Nuevo Centro de Votación</h1>
          <p className="mt-2 text-gray-600">
            Complete la información del centro de votación
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <CentroForm
            campaignId={user?.campaignId || ''}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </div>
      </div>
    </div>
  );
}
