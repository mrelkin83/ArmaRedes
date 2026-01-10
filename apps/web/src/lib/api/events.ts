import { api } from '../api';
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

const EVENTS_BASE = '/v1/events';

export const eventsApi = {
  // Events CRUD
  async getAll(filters?: EventFilters): Promise<Event[]> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.territoryId) params.append('territoryId', filters.territoryId);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.search) params.append('search', filters.search);

    const { data } = await api.get<Event[]>(`${EVENTS_BASE}?${params.toString()}`);
    return data;
  },

  async getOne(id: string): Promise<Event> {
    const { data } = await api.get<Event>(`${EVENTS_BASE}/${id}`);
    return data;
  },

  async create(dto: CreateEventDto): Promise<Event> {
    const { data } = await api.post<Event>(EVENTS_BASE, dto);
    return data;
  },

  async update(id: string, dto: UpdateEventDto): Promise<Event> {
    const { data } = await api.patch<Event>(`${EVENTS_BASE}/${id}`, dto);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${EVENTS_BASE}/${id}`);
  },

  // RSVP endpoints
  async getRsvp(eventId: string): Promise<EventRsvp | null> {
    try {
      const { data } = await api.get<EventRsvp>(`${EVENTS_BASE}/${eventId}/rsvp`);
      return data;
    } catch (error: any) {
      if (error.response?.status === 404) return null;
      throw error;
    }
  },

  async createOrUpdateRsvp(eventId: string, dto: CreateRsvpDto): Promise<EventRsvp> {
    const { data } = await api.post<EventRsvp>(`${EVENTS_BASE}/${eventId}/rsvp`, dto);
    return data;
  },

  async deleteRsvp(eventId: string): Promise<void> {
    await api.delete(`${EVENTS_BASE}/${eventId}/rsvp`);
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
    const { data } = await api.get(`${EVENTS_BASE}/${eventId}/attendees`);
    return data;
  },

  // Reminder endpoints
  async getReminders(eventId: string): Promise<EventReminder[]> {
    const { data } = await api.get<EventReminder[]>(`${EVENTS_BASE}/${eventId}/reminders`);
    return data;
  },

  async createReminder(eventId: string, dto: CreateReminderDto): Promise<EventReminder> {
    const { data } = await api.post<EventReminder>(`${EVENTS_BASE}/${eventId}/reminders`, dto);
    return data;
  },

  async deleteReminder(eventId: string, reminderId: string): Promise<void> {
    await api.delete(`${EVENTS_BASE}/${eventId}/reminders/${reminderId}`);
  },

  // My events
  async getMyEvents(): Promise<Event[]> {
    const { data } = await api.get<Event[]>(`${EVENTS_BASE}/my-events`);
    return data;
  },

  // Upcoming events
  async getUpcoming(limit?: number): Promise<Event[]> {
    const params = limit ? `?limit=${limit}` : '';
    const { data } = await api.get<Event[]>(`${EVENTS_BASE}/upcoming${params}`);
    return data;
  },
};
