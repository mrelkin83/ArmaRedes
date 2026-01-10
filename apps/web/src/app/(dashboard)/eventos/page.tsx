'use client';

import { useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import {
  useEvents,
  useMyEvents,
  useUpcomingEvents,
  useCreateOrUpdateRsvp,
} from '@/hooks/useEvents';
import {
  EventType,
  EventStatus,
  RsvpStatus,
  EVENT_TYPE_LABELS,
  EVENT_STATUS_LABELS,
  RSVP_STATUS_LABELS,
} from '@/types/events';
import type { Event } from '@/types/events';

type ViewMode = 'calendar' | 'list' | 'my-events';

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

export default function EventsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [selectedType, setSelectedType] = useState<EventType | ''>('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);

  // Fetch events based on view mode
  const { data: allEvents = [], isLoading } = useEvents(
    viewMode !== 'my-events' ? { type: selectedType || undefined } : undefined
  );
  const { data: myEvents = [] } = useMyEvents();
  const { data: upcomingEvents = [] } = useUpcomingEvents(10);

  const events = viewMode === 'my-events' ? myEvents : viewMode === 'list' ? upcomingEvents : allEvents;

  const rsvpMutation = useCreateOrUpdateRsvp();

  // Calendar helpers
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getEventsForDay = (day: Date) => {
    return events.filter((event) => {
      const eventDate = new Date(event.startDate);
      return isSameDay(eventDate, day);
    });
  };

  const handleRSVP = (eventId: string, status: RsvpStatus) => {
    rsvpMutation.mutate({ eventId, dto: { status } });
  };

  const stats = {
    total: events.length,
    upcoming: events.filter((e) => new Date(e.startDate) >= new Date()).length,
    myRsvps: viewMode === 'my-events' ? events.filter((e) => e.userRsvp?.status === RsvpStatus.GOING).length : 0,
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando eventos...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Eventos y Calendario</h1>
        <Link
          href="/eventos/nuevo"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Crear Evento
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-600">Total Eventos</div>
          <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="text-sm text-gray-600">Próximos</div>
          <div className="text-2xl font-bold text-blue-600">{stats.upcoming}</div>
        </div>
        {viewMode === 'my-events' && (
          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <div className="text-sm text-gray-600">Mis Confirmaciones</div>
            <div className="text-2xl font-bold text-green-600">{stats.myRsvps}</div>
          </div>
        )}
      </div>

      {/* View mode selector */}
      <div className="flex gap-2">
        <button
          onClick={() => setViewMode('calendar')}
          className={`px-4 py-2 rounded-lg ${
            viewMode === 'calendar' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          Calendario
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`px-4 py-2 rounded-lg ${
            viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          Lista
        </button>
        <button
          onClick={() => setViewMode('my-events')}
          className={`px-4 py-2 rounded-lg ${
            viewMode === 'my-events' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300'
          }`}
        >
          Mis Eventos
        </button>
      </div>

      {/* Type filter */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setSelectedType('')}
          className={`px-3 py-1 rounded-full text-sm ${
            selectedType === '' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700'
          }`}
        >
          Todos
        </button>
        {Object.entries(EVENT_TYPE_LABELS).map(([type, label]) => (
          <button
            key={type}
            onClick={() => setSelectedType(type as EventType)}
            className={`px-3 py-1 rounded-full text-sm ${
              selectedType === type
                ? eventTypeColors[type as EventType]
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          {/* Month navigation */}
          <div className="flex justify-between items-center mb-4">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              ← Anterior
            </button>
            <h2 className="text-xl font-bold capitalize">
              {format(currentMonth, 'MMMM yyyy', { locale: es })}
            </h2>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Siguiente →
            </button>
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-2">
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day) => (
              <div key={day} className="text-center font-semibold text-gray-700 py-2">
                {day}
              </div>
            ))}

            {/* Fill initial empty days */}
            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 bg-gray-50 rounded-lg" />
            ))}

            {/* Days with events */}
            {daysInMonth.map((day) => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  className={`h-24 border rounded-lg p-2 ${
                    isToday ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className={`text-sm font-semibold ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-1 mt-1">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        className={`text-xs px-1 py-0.5 rounded truncate cursor-pointer ${
                          eventTypeColors[event.type]
                        }`}
                        onClick={() => {
                          setSelectedEvent(event);
                          setShowEventModal(true);
                        }}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-xs text-gray-500">+{dayEvents.length - 2} más</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* List View */}
      {(viewMode === 'list' || viewMode === 'my-events') && (
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="bg-white p-8 rounded-lg border border-gray-200 text-center text-gray-500">
              No hay eventos para mostrar
            </div>
          ) : (
            events.map((event) => (
              <div key={event.id} className="bg-white p-6 rounded-lg border border-gray-200">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-3 py-1 rounded-full text-sm ${eventTypeColors[event.type]}`}>
                        {EVENT_TYPE_LABELS[event.type]}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        event.status === EventStatus.PUBLISHED ? 'bg-green-100 text-green-800' :
                        event.status === EventStatus.DRAFT ? 'bg-gray-100 text-gray-800' :
                        event.status === EventStatus.CANCELLED ? 'bg-red-100 text-red-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {EVENT_STATUS_LABELS[event.status]}
                      </span>
                      {viewMode === 'my-events' && event.userRsvp && (
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          event.userRsvp.status === RsvpStatus.GOING ? 'bg-green-100 text-green-800' :
                          event.userRsvp.status === RsvpStatus.MAYBE ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {RSVP_STATUS_LABELS[event.userRsvp.status]}
                        </span>
                      )}
                    </div>
                    <Link href={`/eventos/${event.id}`}>
                      <h3 className="text-xl font-bold text-gray-900 mb-2 hover:text-blue-600 cursor-pointer">
                        {event.title}
                      </h3>
                    </Link>
                    <p className="text-gray-600 mb-3">{event.description}</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-semibold">Fecha:</span>{' '}
                        {format(new Date(event.startDate), "d 'de' MMMM 'de' yyyy", { locale: es })}
                      </div>
                      <div>
                        <span className="font-semibold">Hora:</span>{' '}
                        {format(new Date(event.startDate), 'HH:mm')} - {format(new Date(event.endDate), 'HH:mm')}
                      </div>
                      {event.location && (
                        <div>
                          <span className="font-semibold">Lugar:</span> {event.location}
                        </div>
                      )}
                      {event._count && (
                        <div>
                          <span className="font-semibold">Confirmados:</span> {event._count.rsvps}
                          {event.maxAttendees && ` / ${event.maxAttendees}`}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 ml-4">
                    <button
                      onClick={() => handleRSVP(event.id, RsvpStatus.GOING)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        event.userRsvp?.status === RsvpStatus.GOING
                          ? 'bg-green-600 text-white'
                          : 'bg-white text-green-600 border border-green-600 hover:bg-green-50'
                      }`}
                    >
                      Asistiré
                    </button>
                    <button
                      onClick={() => handleRSVP(event.id, RsvpStatus.MAYBE)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        event.userRsvp?.status === RsvpStatus.MAYBE
                          ? 'bg-yellow-600 text-white'
                          : 'bg-white text-yellow-600 border border-yellow-600 hover:bg-yellow-50'
                      }`}
                    >
                      Tal vez
                    </button>
                    <button
                      onClick={() => handleRSVP(event.id, RsvpStatus.NOT_GOING)}
                      disabled={rsvpMutation.isPending}
                      className={`px-4 py-2 rounded-lg disabled:opacity-50 ${
                        event.userRsvp?.status === RsvpStatus.NOT_GOING
                          ? 'bg-red-600 text-white'
                          : 'bg-white text-red-600 border border-red-600 hover:bg-red-50'
                      }`}
                    >
                      No asistiré
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Event detail modal */}
      {showEventModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowEventModal(false)}>
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-900">{selectedEvent.title}</h2>
              <button onClick={() => setShowEventModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">
                ×
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-sm ${eventTypeColors[selectedEvent.type]}`}>
                  {EVENT_TYPE_LABELS[selectedEvent.type]}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm ${
                  selectedEvent.status === EventStatus.PUBLISHED ? 'bg-green-100 text-green-800' :
                  selectedEvent.status === EventStatus.DRAFT ? 'bg-gray-100 text-gray-800' :
                  selectedEvent.status === EventStatus.CANCELLED ? 'bg-red-100 text-red-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {EVENT_STATUS_LABELS[selectedEvent.status]}
                </span>
              </div>
              <p className="text-gray-600">{selectedEvent.description}</p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-semibold">Fecha:</span>{' '}
                  {format(new Date(selectedEvent.startDate), "d 'de' MMMM 'de' yyyy", { locale: es })}
                </div>
                <div>
                  <span className="font-semibold">Hora:</span>{' '}
                  {format(new Date(selectedEvent.startDate), 'HH:mm')} - {format(new Date(selectedEvent.endDate), 'HH:mm')}
                </div>
                {selectedEvent.location && (
                  <div className="col-span-2">
                    <span className="font-semibold">Lugar:</span> {selectedEvent.location}
                  </div>
                )}
                {selectedEvent._count && (
                  <div>
                    <span className="font-semibold">Confirmados:</span> {selectedEvent._count.rsvps}
                    {selectedEvent.maxAttendees && ` / ${selectedEvent.maxAttendees}`}
                  </div>
                )}
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  onClick={() => {
                    handleRSVP(selectedEvent.id, RsvpStatus.GOING);
                    setShowEventModal(false);
                  }}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  Confirmar Asistencia
                </button>
                <button
                  onClick={() => {
                    handleRSVP(selectedEvent.id, RsvpStatus.MAYBE);
                    setShowEventModal(false);
                  }}
                  className="flex-1 bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700"
                >
                  Tal vez
                </button>
                <Link
                  href={`/eventos/${selectedEvent.id}`}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-center"
                  onClick={() => setShowEventModal(false)}
                >
                  Ver Detalles
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
