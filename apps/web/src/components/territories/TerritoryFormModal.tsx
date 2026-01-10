'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { territoriesApi } from '@/lib/api';
import { toast } from 'sonner';
import { X, MapPin, Loader2 } from 'lucide-react';

const territorySchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  code: z.string().optional(),
  type: z.enum(['DEPARTAMENTO', 'MUNICIPIO', 'COMUNA', 'BARRIO']),
  parentId: z.string().optional(),
});

type TerritoryFormData = z.infer<typeof territorySchema>;

interface TerritoryFormModalProps {
  campaignId: string;
  territory?: any;
  onClose: () => void;
  onSuccess: () => void;
}

const TERRITORY_TYPES = [
  { value: 'DEPARTAMENTO', label: 'Departamento' },
  { value: 'MUNICIPIO', label: 'Municipio' },
  { value: 'COMUNA', label: 'Comuna' },
  { value: 'BARRIO', label: 'Barrio' },
];

export default function TerritoryFormModal({
  campaignId,
  territory,
  onClose,
  onSuccess,
}: TerritoryFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [parents, setParents] = useState<any[]>([]);
  const isEditing = !!territory;

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<TerritoryFormData>({
    resolver: zodResolver(territorySchema),
    defaultValues: territory
      ? {
          name: territory.name,
          code: territory.code || '',
          type: territory.type,
          parentId: territory.parentId || '',
        }
      : {
          name: '',
          code: '',
          type: 'DEPARTAMENTO',
          parentId: '',
        },
  });

  const selectedType = watch('type');

  useEffect(() => {
    loadParents();
  }, [selectedType]);

  const loadParents = async () => {
    if (selectedType === 'DEPARTAMENTO') {
      setParents([]);
      setValue('parentId', '');
      return;
    }

    try {
      // Get parent type based on selected type
      const parentTypes: Record<string, string> = {
        MUNICIPIO: 'DEPARTAMENTO',
        COMUNA: 'MUNICIPIO',
        BARRIO: 'COMUNA',
      };

      const parentType = parentTypes[selectedType];
      if (!parentType) {
        setParents([]);
        return;
      }

      const data = await territoriesApi.getAll(campaignId, { type: parentType });
      setParents(data);
    } catch (error) {
      console.error('Error loading parents:', error);
      setParents([]);
    }
  };

  const onSubmit = async (data: TerritoryFormData) => {
    try {
      setLoading(true);

      const payload: any = {
        name: data.name,
        type: data.type,
      };

      if (data.code) payload.code = data.code;
      if (data.parentId && data.type !== 'DEPARTAMENTO') {
        payload.parentId = data.parentId;
      }

      if (isEditing) {
        await territoriesApi.update(campaignId, territory.id, payload);
        toast.success('Territorio actualizado correctamente');
      } else {
        await territoriesApi.create(campaignId, payload);
        toast.success('Territorio creado correctamente');
      }

      onSuccess();
    } catch (error: any) {
      console.error('Error saving territory:', error);
      toast.error(
        error.response?.data?.message ||
          `Error al ${isEditing ? 'actualizar' : 'crear'} territorio`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary-600" />
            <h2 className="text-xl font-semibold text-gray-900">
              {isEditing ? 'Editar Territorio' : 'Nuevo Territorio'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={loading}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              {...register('name')}
              type="text"
              placeholder="Ej: Antioquia, Medellín..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              disabled={loading}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          {/* Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Código (Opcional)
            </label>
            <input
              {...register('code')}
              type="text"
              placeholder="Ej: 05 (DANE)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              disabled={loading}
            />
            {errors.code && (
              <p className="mt-1 text-sm text-red-600">{errors.code.message}</p>
            )}
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipo <span className="text-red-500">*</span>
            </label>
            <select
              {...register('type')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              disabled={loading}
            >
              {TERRITORY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>
            )}
          </div>

          {/* Parent Territory */}
          {selectedType !== 'DEPARTAMENTO' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {selectedType === 'MUNICIPIO' && 'Departamento'}
                {selectedType === 'COMUNA' && 'Municipio'}
                {selectedType === 'BARRIO' && 'Comuna'}
                {(selectedType === 'MUNICIPIO' || selectedType === 'COMUNA' || selectedType === 'BARRIO') && (
                  <span className="text-red-500"> *</span>
                )}
              </label>
              <select
                {...register('parentId')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                disabled={loading}
              >
                <option value="">Seleccione...</option>
                {parents.map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    {parent.name}
                  </option>
                ))}
              </select>
              {errors.parentId && (
                <p className="mt-1 text-sm text-red-600">{errors.parentId.message}</p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
