'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEvent, useUpdateEvent } from '@/hooks/useEvents';
import {
  EventType,
  EventStatus,
  EVENT_TYPE_LABELS,
  UpdateEventDto,
} from '@/types/events';

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const { data: event, isLoading } = useEvent(eventId);
  const updateEventMutation = useUpdateEvent();

  const [formData, setFormData] = useState<UpdateEventDto>({
    title: '',
    description: '',
    type: EventType.REUNION,
    status: EventStatus.PUBLISHED,
    startDate: '',
    endDate: '',
    location: '',
    maxAttendees: undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Populate form when event loads
  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title,
        description: event.description || '',
        type: event.type,
        status: event.status,
        startDate: event.startDate.slice(0, 16), // Format for datetime-local
        endDate: event.endDate.slice(0, 16),
        location: event.location || '',
        maxAttendees: event.maxAttendees || undefined,
      });
    }
  }, [event]);

  const handleChange = (field: keyof UpdateEventDto, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.title && !formData.title.trim()) {
      newErrors.title = 'El título no puede estar vacío';
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) < new Date(formData.startDate)) {
        newErrors.endDate = 'La fecha de fin debe ser posterior a la de inicio';
      }
    }

    if (formData.maxAttendees && formData.maxAttendees < 1) {
      newErrors.maxAttendees = 'La capacidad debe ser mayor a 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    updateEventMutation.mutate(
      { id: eventId, dto: formData },
      {
        onSuccess: () => {
          router.push(`/eventos/${eventId}`);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando evento...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="text-gray-600 mb-4">Evento no encontrado</div>
        <Link href="/eventos" className="text-blue-600 hover:underline">
          Volver a eventos
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <Link href={`/eventos/${eventId}`} className="text-blue-600 hover:underline mb-2 inline-block">
          ← Volver al evento
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Editar Evento</h1>
        <p className="text-gray-600 mt-2">Actualiza la información del evento</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 space-y-4">
          <h2 className="text-xl font-bold text-gray-900">Información Básica</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Título del evento <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                errors.title ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: Mitin en el Parque Central"
            />
            {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Describe el evento, qué se hará, qué deben llevar los asistentes, etc."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de evento <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.type}
                onChange={(e) => handleChange('type', e.target.value as EventType)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                {Object.entries(EVENT_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estado <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value as EventStatus)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value={EventStatus.DRAFT}>Borrador</option>
                <option value={EventStatus.PUBLISHED}>Publicado</option>
                <option value={EventStatus.CANCELLED}>Cancelado</option>
                <option value={EventStatus.COMPLETED}>Completado</option>
              </select>
            </div>
          </div>
        </div>

        {/* Date and Time */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 space-y-4">
          <h2 className="text-xl font-bold text-gray-900">Fecha y Hora</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha y hora de inicio <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={formData.startDate}
                onChange={(e) => handleChange('startDate', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${
                  errors.startDate ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.startDate && <p className="text-red-500 text-sm mt-1">{errors.startDate}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha y hora de fin <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={formData.endDate}
                onChange={(e) => handleChange('endDate', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${
                  errors.endDate ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.endDate && <p className="text-red-500 text-sm mt-1">{errors.endDate}</p>}
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 space-y-4">
          <h2 className="text-xl font-bold text-gray-900">Ubicación</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Dirección o lugar</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Ej: Parque Central, Calle 10 #20-30"
            />
            <p className="text-sm text-gray-500 mt-1">Opcional: Puedes dejarlo en blanco para eventos virtuales</p>
          </div>
        </div>

        {/* Capacity */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 space-y-4">
          <h2 className="text-xl font-bold text-gray-900">Configuración</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Capacidad máxima (opcional)
            </label>
            <input
              type="number"
              min="1"
              value={formData.maxAttendees || ''}
              onChange={(e) =>
                handleChange('maxAttendees', e.target.value ? parseInt(e.target.value) : undefined)
              }
              className={`w-full px-3 py-2 border rounded-lg ${
                errors.maxAttendees ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ej: 100"
            />
            {errors.maxAttendees && <p className="text-red-500 text-sm mt-1">{errors.maxAttendees}</p>}
            <p className="text-sm text-gray-500 mt-1">
              Deja en blanco si no hay límite de asistentes
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <Link
            href={`/eventos/${eventId}`}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={updateEventMutation.isPending}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {updateEventMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
