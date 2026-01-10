'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { electoralApi } from '@/lib/api/electoral';
import { MesaForm } from '@/components/electoral/MesaForm';

export default function NuevaMesaPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  // Obtener centroId del query param si viene desde un centro específico
  const preselectedCentroId = searchParams.get('centroId') || undefined;

  const createMutation = useMutation({
    mutationFn: (data: any) => electoralApi.posts.create(data),
    onSuccess: (newMesa) => {
      queryClient.invalidateQueries({ queryKey: ['electoral', 'puestos'] });
      queryClient.invalidateQueries({ queryKey: ['electoral', 'centros'] });
      // Redirigir al puesto recién creado
      router.push(`/electoral/puestos/${newMesa.id}`);
    },
    onError: (error: any) => {
      console.error('Error creating puesto:', error);
      alert('Error al crear la mesa electoral. Por favor intente de nuevo.');
    }
  });

  const handleSubmit = async (data: any) => {
    await createMutation.mutateAsync(data);
  };

  const handleCancel = () => {
    if (preselectedCentroId) {
      router.push(`/electoral/centros/${preselectedCentroId}`);
    } else {
      router.push('/electoral/puestos');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-blue-600 hover:text-blue-800 mb-4 inline-flex items-center"
          >
            ← Volver
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Nueva Mesa Electoral</h1>
          <p className="mt-2 text-gray-600">
            Complete la información de la mesa de votación
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <MesaForm
            campaignId={user?.campaignId || ''}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            preselectedCentroId={preselectedCentroId}
          />
        </div>

        {/* Información de ayuda */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-medium text-blue-900 mb-2">💡 Consejos</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• El número de mesa debe ser único dentro del centro de votación</li>
            <li>• El número de votantes debe coincidir con el censo electoral oficial</li>
            <li>• Puede agregar observaciones sobre ubicación específica dentro del centro</li>
            <li>• Las mesas especiales son para cárceles, hospitales o casos particulares</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
