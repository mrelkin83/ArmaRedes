'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { activitiesApi, territoriesApi } from '@/lib/api';
import { X } from 'lucide-react';
import { invalidateGamification } from '@/hooks/useGamification';
import { toast } from 'sonner';
import { CreateActivityInput, Activity, ActivityType } from '@/types/activity';
import { useGeolocation } from '@/hooks/useGeolocation';
import { compressImage } from '@/lib/image-compress';
import { EvidencePicker, EvidenceItem, GeoStatusLine } from './EvidencePicker';

const MAX_EVIDENCES = 5;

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
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  // Id de la actividad ya creada: si falla una subida, el reintento NO la recrea.
  const createdIdRef = useRef<string | null>(null);
  const geo = useGeolocation(isOpen);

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

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['activities'] });
    queryClient.invalidateQueries({ queryKey: ['activities-stats'] });
    queryClient.invalidateQueries({ queryKey: ['activity-evidence'] });
    queryClient.invalidateQueries({ queryKey: ['gamification'] });
    invalidateGamification(queryClient);
  }, [queryClient]);

  const patchItem = (id: string, patch: Partial<EvidenceItem>) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  /** Sube una a una las evidencias no subidas. Devuelve cuántas fallaron. */
  const uploadEvidences = async (activityId: string): Promise<number> => {
    const campaignId = user!.campaignId!;
    let failed = 0;
    for (const item of items) {
      if (item.status === 'done') continue;
      patchItem(item.id, { status: 'uploading', progress: 0, error: undefined });
      try {
        await activitiesApi.uploadEvidence(
          campaignId,
          activityId,
          item.blob,
          {
            latitude: item.geo?.latitude,
            longitude: item.geo?.longitude,
            accuracy: item.geo?.accuracy,
            capturedAt: item.capturedAt,
          },
          (progress) => patchItem(item.id, { progress }),
        );
        patchItem(item.id, { status: 'done', progress: 100 });
      } catch (error: any) {
        failed += 1;
        const message = error.response?.data?.message;
        patchItem(item.id, {
          status: 'error',
          error: Array.isArray(message) ? message.join(', ') : message || 'Falló la subida',
        });
      }
    }
    return failed;
  };

  const onSubmit = async (data: CreateActivityInput) => {
    const requiresEvidence = !!selectedType?.requiresEvidence;
    const existingEvidences = activity?._count?.evidences ?? 0;
    if (requiresEvidence && items.length === 0 && existingEvidences === 0) {
      toast.error('Agrega al menos una foto de evidencia');
      return;
    }

    setSaving(true);
    try {
      let activityId = createdIdRef.current ?? activity?.id ?? null;

      if (!activityId) {
        const current = geo.getCurrent();
        const created = await activitiesApi.create(user!.campaignId!, {
          ...data,
          ...(current && {
            latitude: current.latitude,
            longitude: current.longitude,
            locationAccuracy: current.accuracy,
          }),
        });
        activityId = created.id as string;
        createdIdRef.current = activityId;
      } else if (activity && !createdIdRef.current) {
        await activitiesApi.update(user!.campaignId!, activity.id, data);
      }

      const failed = items.length > 0 ? await uploadEvidences(activityId) : 0;
      invalidateAll();

      if (failed > 0) {
        toast.error(
          `${failed} foto(s) no se pudieron subir. La actividad quedó guardada: pulsa "Reintentar subida".`
        );
        return;
      }

      toast.success(
        activity ? 'Actividad actualizada exitosamente' : 'Actividad creada exitosamente'
      );
      handleClose();
    } catch (error: any) {
      const message = error.response?.data?.message;
      toast.error(
        (Array.isArray(message) ? message.join(', ') : message) ||
          (activity ? 'Error al actualizar actividad' : 'Error al crear actividad')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFiles = async (files: File[]) => {
    const room = MAX_EVIDENCES - items.length;
    const accepted = files.filter((f) => f.type.startsWith('image/')).slice(0, room);
    if (accepted.length < files.length) {
      toast.error(`Solo imágenes, máximo ${MAX_EVIDENCES} por actividad`);
    }
    if (accepted.length === 0) return;

    setProcessing(true);
    const position = geo.getCurrent();
    const added: EvidenceItem[] = [];
    for (const file of accepted) {
      try {
        const blob = await compressImage(file, 1600, 0.8);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          blob,
          previewUrl: URL.createObjectURL(blob),
          capturedAt: new Date().toISOString(),
          geo: position,
          status: 'pending',
          progress: 0,
        });
      } catch {
        toast.error(`No se pudo procesar "${file.name}"`);
      }
    }
    setItems((prev) => [...prev, ...added]);
    setProcessing(false);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
  };

  const handleClose = () => {
    items.forEach((it) => URL.revokeObjectURL(it.previewUrl));
    setItems([]);
    createdIdRef.current = null;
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
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-xl">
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
        <form onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-6">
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

            {/* Evidencia (foto + geolocalización) */}
            {selectedType?.requiresEvidence ? (
              <EvidencePicker
                items={items}
                maxItems={MAX_EVIDENCES}
                disabled={saving}
                processing={processing}
                geoStatus={geo.status}
                geoPosition={geo.position}
                onRetryGeo={geo.request}
                onFiles={handleFiles}
                onRemove={removeItem}
              />
            ) : (
              <GeoStatusLine status={geo.status} position={geo.position} onRetry={geo.request} />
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
              disabled={saving || processing}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving
                ? 'Guardando...'
                : items.some((it) => it.status === 'error')
                  ? 'Reintentar subida'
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
