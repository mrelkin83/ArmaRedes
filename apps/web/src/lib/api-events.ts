import { api } from './api';

// Events API
export const eventsApi = {
  getAll: async (campaignId: string, filters?: {
    type?: string;
    territoryId?: string;
    upcoming?: boolean;
    past?: boolean;
  }) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/events`, {
      params: filters,
    });
    return data;
  },

  getById: async (campaignId: string, eventId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/events/${eventId}`);
    return data;
  },

  getMyEvents: async (campaignId: string, upcoming?: boolean) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/events/my-events`, {
      params: { upcoming },
    });
    return data;
  },

  create: async (campaignId: string, eventData: any) => {
    const { data } = await api.post(`/v1/campaigns/${campaignId}/events`, eventData);
    return data;
  },

  update: async (campaignId: string, eventId: string, eventData: any) => {
    const { data } = await api.patch(`/v1/campaigns/${campaignId}/events/${eventId}`, eventData);
    return data;
  },

  delete: async (campaignId: string, eventId: string) => {
    const { data } = await api.delete(`/v1/campaigns/${campaignId}/events/${eventId}`);
    return data;
  },

  rsvp: async (campaignId: string, eventId: string, rsvpData: {
    status: 'GOING' | 'MAYBE' | 'NOT_GOING';
    notes?: string;
  }) => {
    const { data } = await api.post(`/v1/campaigns/${campaignId}/events/${eventId}/rsvp`, rsvpData);
    return data;
  },

  getAttendees: async (campaignId: string, eventId: string, status?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/events/${eventId}/attendees`, {
      params: { status },
    });
    return data;
  },
};
