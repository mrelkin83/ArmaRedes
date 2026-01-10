'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  useEvent,
  useEventRsvp,
  useCreateOrUpdateRsvp,
  useDeleteRsvp,
  useEventAttendees,
  useEventReminders,
  useCreateReminder,
  useDeleteReminder,
  useDeleteEvent,
} from '@/hooks/useEvents';
import {
  EventType,
  EventStatus,
  RsvpStatus,
  ReminderType,
  ReminderTiming,
  EVENT_TYPE_LABELS,
  EVENT_STATUS_LABELS,
  RSVP_STATUS_LABELS,
  REMINDER_TIMING_LABELS,
} from '@/types/events';

const eventTypeColors: Record<EventType, string> = {
  [EventType.MITIN]: 'bg-red-100 text-red-800 border-red-200',
  [EventType.REUNION]: 'bg-blue-100 text-blue-800 border-blue-200',
  [EventType.CAPACITACION]: 'bg-green-100 text-green-800 border-green-200',
  [EventType.PUERTA_A_PUERTA]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  [EventType.RECORRIDO]: 'bg-purple-100 text-purple-800 border-purple-200',
  [EventType.ENCUENTRO_COMUNITARIO]: 'bg-orange-100 text-orange-800 border-orange-200',
  [EventType.CONFERENCIA_PRENSA]: 'bg-teal-100 text-teal-800 border-teal-200',
  [EventType.OTRO]: 'bg-gray-100 text-gray-800 border-gray-200',
};

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [showReminderForm, setShowReminderForm] = useState(false);
  const [selectedReminderType, setSelectedReminderType] = useState<ReminderType>(ReminderType.IN_APP);
  const [selectedReminderTiming, setSelectedReminderTiming] = useState<ReminderTiming>(ReminderTiming.ONE_DAY_BEFORE);
  const [customMinutes, setCustomMinutes] = useState<number>(60);

  // Queries
  const { data: event, isLoading } = useEvent(eventId);
  const { data: rsvp } = useEventRsvp(eventId);
  const { data: attendees = [] } = useEventAttendees(eventId);
  const { data: reminders = [] } = useEventReminders(eventId);

  // Mutations
  const rsvpMutation = useCreateOrUpdateRsvp();
  const deleteRsvpMutation = useDeleteRsvp();
  const createReminderMutation = useCreateReminder();
  const deleteReminderMutation = useDeleteReminder();
  const deleteEventMutation = useDeleteEvent();

  const handleRSVP = (status: RsvpStatus) => {
    rsvpMutation.mutate({ eventId, dto: { status } });
  };

  const handleCancelRSVP = () => {
    deleteRsvpMutation.mutate(eventId);
  };

  const handleCreateReminder = () => {
    createReminderMutation.mutate(
      {
        eventId,
        dto: {
          type: selectedReminderType,
          timing: selectedReminderTiming,
          minutesBefore: selectedReminderTiming === ReminderTiming.CUSTOM ? customMinutes : undefined,
        },
      },
      {
        onSuccess: () => {
          setShowReminderForm(false);
          setSelectedReminderType(ReminderType.IN_APP);
          setSelectedReminderTiming(ReminderTiming.ONE_DAY_BEFORE);
          setCustomMinutes(60);
        },
      }
    );
  };

  const handleDeleteReminder = (reminderId: string) => {
    deleteReminderMutation.mutate({ eventId, reminderId });
  };

  const handleDeleteEvent = () => {
    if (confirm('¿Estás seguro de que quieres eliminar este evento?')) {
      deleteEventMutation.mutate(eventId, {
        onSuccess: () => {
          router.push('/eventos');
        },
      });
    }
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

  const isUpcoming = new Date(event.startDate) >= new Date();
  const isPast = new Date(event.endDate) < new Date();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <Link href="/eventos" className="text-blue-600 hover:underline mb-2 inline-block">
            ← Volver a eventos
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">{event.title}</h1>
          <div className="flex gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-sm ${eventTypeColors[event.type]}`}>
              {EVENT_TYPE_LABELS[event.type]}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-sm ${
                event.status === EventStatus.PUBLISHED
                  ? 'bg-green-100 text-green-800'
                  : event.status === EventStatus.DRAFT
                  ? 'bg-gray-100 text-gray-800'
                  : event.status === EventStatus.CANCELLED
                  ? 'bg-red-100 text-red-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {EVENT_STATUS_LABELS[event.status]}
            </span>
            {isPast && (
              <span className="px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-800">Finalizado</span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/eventos/${eventId}/editar`}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
          >
            Editar
          </Link>
          <button
            onClick={handleDeleteEvent}
            disabled={deleteEventMutation.isPending}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            Eliminar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Details */}
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Detalles del Evento</h2>

            <div className="space-y-4">
              {event.description && (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">Descripción</h3>
                  <p className="text-gray-600">{event.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">Fecha</h3>
                  <p className="text-gray-600">
                    {format(new Date(event.startDate), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">Horario</h3>
                  <p className="text-gray-600">
                    {format(new Date(event.startDate), 'HH:mm')} - {format(new Date(event.endDate), 'HH:mm')}
                  </p>
                </div>

                {event.location && (
                  <div className="col-span-2">
                    <h3 className="font-semibold text-gray-700 mb-1">Ubicación</h3>
                    <p className="text-gray-600">{event.location}</p>
                  </div>
                )}

                {event.territory && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-1">Territorio</h3>
                    <p className="text-gray-600">{event.territory.name}</p>
                  </div>
                )}

                {event.maxAttendees && (
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-1">Capacidad</h3>
                    <p className="text-gray-600">
                      {event._count?.rsvps || 0} / {event.maxAttendees} confirmados
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RSVP Section */}
          {isUpcoming && event.status === EventStatus.PUBLISHED && (
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Tu Confirmación</h2>

              {rsvp ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600">
                        Estado actual:{' '}
                        <span
                          className={`font-semibold ${
                            rsvp.status === RsvpStatus.GOING
                              ? 'text-green-600'
                              : rsvp.status === RsvpStatus.MAYBE
                              ? 'text-yellow-600'
                              : 'text-red-600'
                          }`}
                        >
                          {RSVP_STATUS_LABELS[rsvp.status]}
                        </span>
                      </p>
                      {rsvp.notes && <p className="text-sm text-gray-500 mt-1">Notas: {rsvp.notes}</p>}
                    </div>
                    <button
                      onClick={handleCancelRSVP}
                      disabled={deleteRsvpMutation.isPending}
                      className="text-red-600 hover:text-red-700 text-sm disabled:opacity-50"
                    >
                      Cancelar confirmación
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleRSVP(RsvpStatus.GOING)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        rsvp.status === RsvpStatus.GOING
                          ? 'bg-green-600 text-white'
                          : 'bg-white text-green-600 border border-green-600 hover:bg-green-50'
                      }`}
                    >
                      Asistiré
                    </button>
                    <button
                      onClick={() => handleRSVP(RsvpStatus.MAYBE)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        rsvp.status === RsvpStatus.MAYBE
                          ? 'bg-yellow-600 text-white'
                          : 'bg-white text-yellow-600 border border-yellow-600 hover:bg-yellow-50'
                      }`}
                    >
                      Tal vez
                    </button>
                    <button
                      onClick={() => handleRSVP(RsvpStatus.NOT_GOING)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        rsvp.status === RsvpStatus.NOT_GOING
                          ? 'bg-red-600 text-white'
                          : 'bg-white text-red-600 border border-red-600 hover:bg-red-50'
                      }`}
                    >
                      No asistiré
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-gray-600 mb-4">¿Vas a asistir a este evento?</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleRSVP(RsvpStatus.GOING)}
                      disabled={rsvpMutation.isPending}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Asistiré
                    </button>
                    <button
                      onClick={() => handleRSVP(RsvpStatus.MAYBE)}
                      disabled={rsvpMutation.isPending}
                      className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 disabled:opacity-50"
                    >
                      Tal vez
                    </button>
                    <button
                      onClick={() => handleRSVP(RsvpStatus.NOT_GOING)}
                      disabled={rsvpMutation.isPending}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
                    >
                      No asistiré
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Attendees */}
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Asistentes ({attendees.length})
            </h2>

            {attendees.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Aún no hay confirmaciones</p>
            ) : (
              <div className="space-y-3">
                {attendees.map((attendee) => (
                  <div key={attendee.user.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold">
                          {attendee.user.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{attendee.user.fullName}</p>
                        <p className="text-sm text-gray-500">{attendee.user.email}</p>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        attendee.status === 'GOING'
                          ? 'bg-green-100 text-green-800'
                          : attendee.status === 'MAYBE'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {attendee.status === 'GOING' ? 'Confirmado' : attendee.status === 'MAYBE' ? 'Tal vez' : 'No asiste'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Reminders */}
          {isUpcoming && rsvp?.status === RsvpStatus.GOING && (
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Recordatorios</h2>
                <button
                  onClick={() => setShowReminderForm(!showReminderForm)}
                  className="text-blue-600 hover:text-blue-700 text-sm"
                >
                  {showReminderForm ? 'Cancelar' : '+ Agregar'}
                </button>
              </div>

              {showReminderForm && (
                <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Canal</label>
                    <select
                      value={selectedReminderType}
                      onChange={(e) => setSelectedReminderType(e.target.value as ReminderType)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value={ReminderType.IN_APP}>En la app</option>
                      <option value={ReminderType.EMAIL}>Email</option>
                      <option value={ReminderType.SMS}>SMS</option>
                      <option value={ReminderType.PUSH}>Push notification</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cuándo</label>
                    <select
                      value={selectedReminderTiming}
                      onChange={(e) => setSelectedReminderTiming(e.target.value as ReminderTiming)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      {Object.entries(REMINDER_TIMING_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedReminderTiming === ReminderTiming.CUSTOM && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Minutos antes</label>
                      <input
                        type="number"
                        min="1"
                        value={customMinutes}
                        onChange={(e) => setCustomMinutes(parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  )}

                  <button
                    onClick={handleCreateReminder}
                    disabled={createReminderMutation.isPending}
                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    Crear Recordatorio
                  </button>
                </div>
              )}

              {reminders.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">No tienes recordatorios configurados</p>
              ) : (
                <div className="space-y-2">
                  {reminders.map((reminder) => (
                    <div key={reminder.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {REMINDER_TIMING_LABELS[reminder.timing]}
                        </p>
                        <p className="text-xs text-gray-500">
                          {reminder.type === ReminderType.IN_APP
                            ? 'En la app'
                            : reminder.type === ReminderType.EMAIL
                            ? 'Email'
                            : reminder.type === ReminderType.SMS
                            ? 'SMS'
                            : 'Push'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteReminder(reminder.id)}
                        disabled={deleteReminderMutation.isPending}
                        className="text-red-600 hover:text-red-700 text-sm disabled:opacity-50"
                      >
                        Eliminar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick Stats */}
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Estadísticas</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total confirmados</span>
                <span className="font-semibold text-gray-900">{event._count?.rsvps || 0}</span>
              </div>
              {event.maxAttendees && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Capacidad restante</span>
                  <span className="font-semibold text-gray-900">
                    {event.maxAttendees - (event._count?.rsvps || 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Creado el</span>
                <span className="font-semibold text-gray-900">
                  {format(new Date(event.createdAt), 'dd/MM/yyyy')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
