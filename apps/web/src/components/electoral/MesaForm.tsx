'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { electoralApi } from '@/lib/api/electoral';

interface MesaFormData {
  numero: string;
  centroId: string;
  votantes: number;
  tipo?: 'ORDINARIA' | 'ESPECIAL';
  observaciones?: string;
}

interface MesaFormProps {
  campaignId: string;
  initialData?: MesaFormData & { id: string };
  onSubmit: (data: MesaFormData) => Promise<void>;
  onCancel: () => void;
  preselectedCentroId?: string;
}

export function MesaForm({
  campaignId,
  initialData,
  onSubmit,
  onCancel,
  preselectedCentroId
}: MesaFormProps) {
  const [formData, setFormData] = useState<MesaFormData>({
    numero: initialData?.numero || '',
    centroId: initialData?.centroId || preselectedCentroId || '',
    votantes: initialData?.votantes || 0,
    tipo: initialData?.tipo || 'ORDINARIA',
    observaciones: initialData?.observaciones || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cargar centros de votación
  const { data: centros, isLoading: loadingCentros } = useQuery({
    queryKey: ['electoral', 'centros', campaignId],
    queryFn: () => electoralApi.votingCenters.getAll(),
    enabled: !!campaignId,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Limpiar error del campo
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const numValue = value === '' ? 0 : parseInt(value, 10);
    setFormData(prev => ({ ...prev, [name]: numValue }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.numero.trim()) {
      newErrors.numero = 'El número de mesa es requerido';
    }

    if (!formData.centroId) {
      newErrors.centroId = 'Debe seleccionar un centro de votación';
    }

    if (formData.votantes < 0) {
      newErrors.votantes = 'El número de votantes no puede ser negativo';
    }

    if (formData.votantes > 1000) {
      newErrors.votantes = 'El número de votantes parece excesivo (máx 1000)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Error submitting form:', error);
      alert('Error al guardar la mesa. Por favor intente de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCentro = centros?.find((c: any) => c.id === formData.centroId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        {/* Centro de Votación */}
        <div>
          <label htmlFor="centroId" className="block text-sm font-medium text-gray-700 mb-1">
            Centro de Votación *
          </label>
          <select
            id="centroId"
            name="centroId"
            value={formData.centroId}
            onChange={handleChange}
            disabled={loadingCentros || !!preselectedCentroId}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
              errors.centroId ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">-- Seleccione un centro --</option>
            {centros?.map((centro: any) => (
              <option key={centro.id} value={centro.id}>
                {centro.name} - {centro.municipio}
              </option>
            ))}
          </select>
          {errors.centroId && <p className="mt-1 text-sm text-red-600">{errors.centroId}</p>}

          {selectedCentro && (
            <div className="mt-2 p-3 bg-blue-50 rounded-md text-sm">
              <p className="font-medium text-blue-900">{selectedCentro.name}</p>
              <p className="text-blue-700">{selectedCentro.address}</p>
              <p className="text-blue-600">{selectedCentro.municipality}, {selectedCentro.department}</p>
            </div>
          )}
        </div>

        {/* Número de Mesa */}
        <div>
          <label htmlFor="numero" className="block text-sm font-medium text-gray-700 mb-1">
            Número de Mesa *
          </label>
          <input
            type="text"
            id="numero"
            name="numero"
            value={formData.numero}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.numero ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: MESA-001 o M-1"
          />
          {errors.numero && <p className="mt-1 text-sm text-red-600">{errors.numero}</p>}
          <p className="mt-1 text-xs text-gray-500">
            Ingrese el número o código de identificación de la mesa
          </p>
        </div>

        {/* Tipo de Mesa */}
        <div>
          <label htmlFor="tipo" className="block text-sm font-medium text-gray-700 mb-1">
            Tipo de Mesa
          </label>
          <select
            id="tipo"
            name="tipo"
            value={formData.tipo}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value="ORDINARIA">Ordinaria</option>
            <option value="ESPECIAL">Especial</option>
          </select>
          <p className="mt-1 text-xs text-gray-500">
            Ordinaria: mesa regular | Especial: cárcel, hospital, etc.
          </p>
        </div>

        {/* Número de Votantes */}
        <div>
          <label htmlFor="votantes" className="block text-sm font-medium text-gray-700 mb-1">
            Número de Votantes Registrados *
          </label>
          <input
            type="number"
            id="votantes"
            name="votantes"
            value={formData.votantes}
            onChange={handleNumberChange}
            min="0"
            max="1000"
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.votantes ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: 300"
          />
          {errors.votantes && <p className="mt-1 text-sm text-red-600">{errors.votantes}</p>}
          <p className="mt-1 text-xs text-gray-500">
            Número de ciudadanos asignados a esta mesa según el censo electoral
          </p>
        </div>

        {/* Observaciones */}
        <div>
          <label htmlFor="observaciones" className="block text-sm font-medium text-gray-700 mb-1">
            Observaciones
          </label>
          <textarea
            id="observaciones"
            name="observaciones"
            value={formData.observaciones}
            onChange={handleChange}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            placeholder="Ingrese cualquier observación relevante sobre esta mesa..."
          />
          <p className="mt-1 text-xs text-gray-500">
            Información adicional, ubicación específica dentro del centro, etc.
          </p>
        </div>
      </div>

      {/* Resumen */}
      {formData.centroId && formData.numero && (
        <div className="p-4 bg-gray-50 rounded-md border border-gray-200">
          <h4 className="font-medium text-gray-900 mb-2">Resumen de la Mesa</h4>
          <div className="text-sm space-y-1">
            <p><span className="font-medium">Mesa:</span> {formData.numero}</p>
            <p><span className="font-medium">Centro:</span> {selectedCentro?.name}</p>
            <p><span className="font-medium">Tipo:</span> {formData.tipo === 'ORDINARIA' ? 'Ordinaria' : 'Especial'}</p>
            <p><span className="font-medium">Votantes:</span> {formData.votantes.toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Botones */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Guardando...' : initialData ? 'Actualizar Mesa' : 'Crear Mesa'}
        </button>
      </div>
    </form>
  );
}
