import { api } from './api';

export const notificationsApi = {
  getAll: async (campaignId: string, params?: {
    isRead?: boolean;
    type?: string;
    limit?: number;
    offset?: number;
  }) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/notifications`, {
      params,
    });
    return data;
  },

  getById: async (campaignId: string, notificationId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/notifications/${notificationId}`);
    return data;
  },

  getUnreadCount: async (campaignId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/notifications/unread-count`);
    return data;
  },

  markAsRead: async (campaignId: string, notificationId: string) => {
    const { data } = await api.patch(`/v1/campaigns/${campaignId}/notifications/${notificationId}/read`);
    return data;
  },

  markAllAsRead: async (campaignId: string) => {
    const { data } = await api.post(`/v1/campaigns/${campaignId}/notifications/mark-all-read`);
    return data;
  },

  delete: async (campaignId: string, notificationId: string) => {
    const { data } = await api.delete(`/v1/campaigns/${campaignId}/notifications/${notificationId}`);
    return data;
  },

  // Preferences
  getPreferences: async (campaignId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/notifications/preferences`);
    return data;
  },

  updatePreferences: async (campaignId: string, preferences: any) => {
    const { data } = await api.patch(`/v1/campaigns/${campaignId}/notifications/preferences`, preferences);
    return data;
  },
};
