'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { territoriesApi } from '@/lib/api';
import { VotingCenterType } from '@/types/electoral';

interface CentroFormData {
  name: string;
  code: string;
  type: VotingCenterType;
  address: string;
  municipality: string;
  department: string;
  territoryId?: string;
  latitude?: number;
  longitude?: number;
  capacity?: number;
}

interface CentroFormProps {
  campaignId: string;
  initialData?: CentroFormData & { id: string };
  onSubmit: (data: CentroFormData) => Promise<void>;
  onCancel: () => void;
}

export function CentroForm({ campaignId, initialData, onSubmit, onCancel }: CentroFormProps) {
  const [formData, setFormData] = useState<CentroFormData>({
    name: initialData?.name || '',
    code: initialData?.code || '',
    type: initialData?.type || VotingCenterType.URBANO,
    address: initialData?.address || '',
    municipality: initialData?.municipality || '',
    department: initialData?.department || '',
    territoryId: initialData?.territoryId || '',
    latitude: initialData?.latitude,
    longitude: initialData?.longitude,
    capacity: initialData?.capacity,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cargar territorios
  const { data: territories } = useQuery({
    queryKey: ['territories', campaignId],
    queryFn: () => territoriesApi.getAll(campaignId),
    enabled: !!campaignId,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Limpiar error del campo
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const numValue = value === '' ? undefined : parseFloat(value);
    setFormData(prev => ({ ...prev, [name]: numValue }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es requerido';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'El código es requerido';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'La dirección es requerida';
    }

    if (!formData.municipality.trim()) {
      newErrors.municipality = 'El municipio es requerido';
    }

    if (!formData.department.trim()) {
      newErrors.department = 'El departamento es requerido';
    }

    // Validar coordenadas (ambas o ninguna)
    if ((formData.latitude !== undefined && formData.longitude === undefined) ||
        (formData.latitude === undefined && formData.longitude !== undefined)) {
      newErrors.latitude = 'Debe ingresar ambas coordenadas o ninguna';
      newErrors.longitude = 'Debe ingresar ambas coordenadas o ninguna';
    }

    if (formData.latitude !== undefined && (formData.latitude < -90 || formData.latitude > 90)) {
      newErrors.latitude = 'Latitud debe estar entre -90 y 90';
    }

    if (formData.longitude !== undefined && (formData.longitude < -180 || formData.longitude > 180)) {
      newErrors.longitude = 'Longitud debe estar entre -180 y 180';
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
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Nombre */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Nombre del Centro *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: Institución Educativa San José"
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        {/* Código */}
        <div>
          <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
            Código *
          </label>
          <input
            type="text"
            id="code"
            name="code"
            value={formData.code}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.code ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: CV-001"
          />
          {errors.code && <p className="mt-1 text-sm text-red-600">{errors.code}</p>}
        </div>

        {/* Tipo */}
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
            Tipo *
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value={VotingCenterType.URBANO}>Urbano</option>
            <option value={VotingCenterType.RURAL}>Rural</option>
          </select>
        </div>

        {/* Capacidad */}
        <div>
          <label htmlFor="capacity" className="block text-sm font-medium text-gray-700 mb-1">
            Capacidad (votantes estimados)
          </label>
          <input
            type="number"
            id="capacity"
            name="capacity"
            value={formData.capacity || ''}
            onChange={handleNumberChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            placeholder="Ej: 5000"
            min="0"
          />
        </div>

        {/* Dirección */}
        <div className="md:col-span-2">
          <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
            Dirección *
          </label>
          <input
            type="text"
            id="address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.address ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: Calle 45 #12-34, Barrio Centro"
          />
          {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address}</p>}
        </div>

        {/* Municipio */}
        <div>
          <label htmlFor="municipality" className="block text-sm font-medium text-gray-700 mb-1">
            Municipio *
          </label>
          <input
            type="text"
            id="municipality"
            name="municipality"
            value={formData.municipality}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.municipality ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: Medellín"
          />
          {errors.municipality && <p className="mt-1 text-sm text-red-600">{errors.municipality}</p>}
        </div>

        {/* Departamento */}
        <div>
          <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
            Departamento *
          </label>
          <input
            type="text"
            id="department"
            name="department"
            value={formData.department}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.department ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: Antioquia"
          />
          {errors.department && <p className="mt-1 text-sm text-red-600">{errors.department}</p>}
        </div>

        {/* Territorio */}
        <div className="md:col-span-2">
          <label htmlFor="territoryId" className="block text-sm font-medium text-gray-700 mb-1">
            Territorio Asignado
          </label>
          <select
            id="territoryId"
            name="territoryId"
            value={formData.territoryId}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Sin asignar --</option>
            {territories?.map((territory: any) => (
              <option key={territory.id} value={territory.id}>
                {territory.name} ({territory.type})
              </option>
            ))}
          </select>
        </div>

        {/* Coordenadas GPS */}
        <div>
          <label htmlFor="latitude" className="block text-sm font-medium text-gray-700 mb-1">
            Latitud
          </label>
          <input
            type="number"
            id="latitude"
            name="latitude"
            value={formData.latitude || ''}
            onChange={handleNumberChange}
            step="0.000001"
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.latitude ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: 6.244203"
          />
          {errors.latitude && <p className="mt-1 text-sm text-red-600">{errors.latitude}</p>}
        </div>

        <div>
          <label htmlFor="longitude" className="block text-sm font-medium text-gray-700 mb-1">
            Longitud
          </label>
          <input
            type="number"
            id="longitude"
            name="longitude"
            value={formData.longitude || ''}
            onChange={handleNumberChange}
            step="0.000001"
            className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.longitude ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ej: -75.581212"
          />
          {errors.longitude && <p className="mt-1 text-sm text-red-600">{errors.longitude}</p>}
        </div>
      </div>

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
          {isSubmitting ? 'Guardando...' : initialData ? 'Actualizar Centro' : 'Crear Centro'}
        </button>
      </div>
    </form>
  );
}
