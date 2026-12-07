'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { activitiesApi, territoriesApi } from '@/lib/api';
import { X } from 'lucide-react';
import { invalidateGamification } from '@/hooks/useGamification';
import { toast } from 'sonner';
import { CreateActivityInput, Activity, ActivityType } from '@/types/activity';

interface ActivityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  activity?: Activity | null;
}

export function ActivityFormModal({
  isOpen,
  onClose,
  activity,
}: ActivityFormModalProps) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [selectedType, setSelectedType] = useState<ActivityType | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateActivityInput>({
    defaultValues: activity
      ? {
          activityTypeId: activity.activityTypeId,
          territoryId: activity.territoryId,
          title: activity.title,
          description: activity.description,
        }
      : {},
  });

  const activityTypeId = watch('activityTypeId');

  // Fetch activity types
  const { data: activityTypes } = useQuery({
    queryKey: ['activity-types', user?.campaignId],
    queryFn: () => activitiesApi.getActivityTypes(user!.campaignId!),
    enabled: !!user?.campaignId && isOpen,
  });

  // Territorios para el selector (antes quedaba siempre vacío)
  const { data: territories } = useQuery({
    queryKey: ['territories', user?.campaignId],
    queryFn: () => territoriesApi.getAll(user!.campaignId!),
    enabled: !!user?.campaignId && isOpen,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateActivityInput) =>
      activitiesApi.create(user!.campaignId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['activities-stats'] });
      queryClient.invalidateQueries({ queryKey: ['gamification'] });
      invalidateGamification(queryClient);
      toast.success('Actividad creada exitosamente');
      handleClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al crear actividad');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: CreateActivityInput) =>
      activitiesApi.update(user!.campaignId!, activity!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      toast.success('Actividad actualizada exitosamente');
      handleClose();
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message || 'Error al actualizar actividad'
      );
    },
  });

  const onSubmit = (data: CreateActivityInput) => {
    if (activity) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedType(null);
    onClose();
  };

  useEffect(() => {
    if (activity) {
      reset({
        activityTypeId: activity.activityTypeId,
        territoryId: activity.territoryId,
        title: activity.title,
        description: activity.description,
      });
    } else {
      reset({});
    }
  }, [activity, reset]);

  useEffect(() => {
    if (activityTypeId && activityTypes) {
      const type = activityTypes.find((t: ActivityType) => t.id === activityTypeId);
      setSelectedType(type || null);
    }
  }, [activityTypeId, activityTypes]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b p-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {activity ? 'Editar Actividad' : 'Nueva Actividad'}
          </h2>
          <button
            onClick={handleClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6">
          <div className="space-y-6">
            {/* Activity Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Tipo de Actividad *
              </label>
              <select
                {...register('activityTypeId', {
                  required: 'El tipo de actividad es requerido',
                })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Seleccione un tipo</option>
                {activityTypes?.map((type: ActivityType) => (
                  <option key={type.id} value={type.id}>
                    {type.icon} {type.name} ({type.points} pts)
                  </option>
                ))}
              </select>
              {errors.activityTypeId && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.activityTypeId.message}
                </p>
              )}
              {selectedType && (
                <div className="mt-2 rounded-lg bg-blue-50 p-3">
                  <p className="text-sm text-blue-800">
                    {selectedType.description}
                  </p>
                  {selectedType.requiresApproval && (
                    <p className="mt-1 text-xs text-blue-600">
                      ⚠️ Esta actividad requiere aprobación
                    </p>
                  )}
                  {selectedType.requiresEvidence && (
                    <p className="mt-1 text-xs text-blue-600">
                      📸 Esta actividad requiere evidencia
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Título *
              </label>
              <input
                type="text"
                {...register('title', { required: 'El título es requerido' })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Ej: Visita puerta a puerta en el barrio..."
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Descripción
              </label>
              <textarea
                {...register('description')}
                rows={4}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Describe los detalles de tu actividad..."
              />
            </div>

            {/* Territory - Optional */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Territorio (Opcional)
              </label>
              <select
                {...register('territoryId')}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Sin territorio específico</option>
                {(territories ?? []).map((territory: any) => (
                  <option key={territory.id} value={territory.id}>
                    {territory.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Evidence Upload - TODO */}
            {selectedType?.requiresEvidence && (
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Evidencia (Fotos/Videos)
                </label>
                <div className="mt-1 rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
                  <p className="text-sm text-gray-500">
                    La carga de archivos será implementada próximamente
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-8 flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {createMutation.isPending || updateMutation.isPending
                ? 'Guardando...'
                : activity
                  ? 'Actualizar'
                  : 'Crear Actividad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
