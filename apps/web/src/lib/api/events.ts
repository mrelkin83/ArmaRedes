import { api } from '../api';
import { useAuthStore } from '@/store/authStore';
import type {
  Event,
  EventRsvp,
  EventReminder,
  CreateEventDto,
  UpdateEventDto,
  CreateRsvpDto,
  CreateReminderDto,
  EventFilters,
} from '@/types/events';

/**
 * Los eventos son un recurso de campaña en el backend
 * (`/campaigns/:campaignId/events`). Este cliente apuntaba a `/events`, que no
 * existe, de modo que todas las páginas de eventos recibían 404.
 *
 * El `campaignId` se toma de la sesión para no cambiar la firma de los hooks.
 */
function base(): string {
  const campaignId = useAuthStore.getState().user?.campaignId;

  if (!campaignId) {
    throw new Error('No hay campaña activa en la sesión');
  }

  return `/campaigns/${campaignId}/events`;
}

export const eventsApi = {
  // Events CRUD
  async getAll(filters?: EventFilters): Promise<Event[]> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.territoryId) params.append('territoryId', filters.territoryId);
    if (filters?.startDate) params.append('dateFrom', filters.startDate);
    if (filters?.endDate) params.append('dateTo', filters.endDate);

    const query = params.toString();
    const { data } = await api.get<Event[]>(`${base()}${query ? `?${query}` : ''}`);
    return data;
  },

  async getOne(id: string): Promise<Event> {
    const { data } = await api.get<Event>(`${base()}/${id}`);
    return data;
  },

  async create(dto: CreateEventDto): Promise<Event> {
    const { data } = await api.post<Event>(base(), dto);
    return data;
  },

  async update(id: string, dto: UpdateEventDto): Promise<Event> {
    const { data } = await api.patch<Event>(`${base()}/${id}`, dto);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${base()}/${id}`);
  },

  // RSVP endpoints
  async getRsvp(eventId: string): Promise<EventRsvp | null> {
    // El backend no expone el RSVP propio por separado: se deriva de la lista
    // de asistentes del evento.
    const userId = useAuthStore.getState().user?.id;

    if (!userId) return null;

    try {
      const { data } = await api.get<any[]>(`${base()}/${eventId}/attendees`);
      return data.find((a) => a.userId === userId) ?? null;
    } catch (error: any) {
      if (error.response?.status === 404) return null;
      throw error;
    }
  },

  async createOrUpdateRsvp(eventId: string, dto: CreateRsvpDto): Promise<EventRsvp> {
    const { data } = await api.post<EventRsvp>(`${base()}/${eventId}/rsvp`, dto);
    return data;
  },

  async deleteRsvp(eventId: string): Promise<void> {
    // Cancelar asistencia se modela como un RSVP en estado NOT_GOING.
    await api.post(`${base()}/${eventId}/rsvp`, { status: 'NOT_GOING' });
  },

  async getAttendees(eventId: string): Promise<Array<{
    user: {
      id: string;
      fullName: string;
      email: string;
    };
    status: string;
    createdAt: string;
  }>> {
    const { data } = await api.get(`${base()}/${eventId}/attendees`);
    return data;
  },

  // Reminder endpoints
  async getReminders(eventId: string): Promise<EventReminder[]> {
    const { data } = await api.get<EventReminder[]>(`${base()}/${eventId}/reminders`);
    return data;
  },

  async createReminder(eventId: string, dto: CreateReminderDto): Promise<EventReminder> {
    const { data } = await api.post<EventReminder>(`${base()}/${eventId}/reminders`, dto);
    return data;
  },

  async deleteReminder(_eventId: string, reminderId: string): Promise<void> {
    await api.delete(`${base()}/reminders/${reminderId}`);
  },

  // My events
  async getMyEvents(): Promise<Event[]> {
    const { data } = await api.get<Event[]>(`${base()}/my-events`);
    return data;
  },

  // Upcoming events
  async getUpcoming(limit?: number): Promise<Event[]> {
    const { data } = await api.get<Event[]>(`${base()}?upcoming=true`);
    return typeof limit === 'number' ? data.slice(0, limit) : data;
  },
};
