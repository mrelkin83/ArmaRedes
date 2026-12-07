import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

// Create axios instance
export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor - Handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = useAuthStore.getState().refreshToken;
      if (!refreshToken) {
        useAuthStore.getState().logout();
        return Promise.reject(error);
      }

      try {
        // Try to refresh token
        const { data } = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        // Update tokens
        useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);

        // Retry original request with new token
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, logout user
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

// Auth API
export const authApi = {
  login: async (email: string, password: string, campaignId?: string) => {
    const { data } = await api.post('/auth/login', { email, password, campaignId });
    return data;
  },

  register: async (userData: any) => {
    const { data } = await api.post('/auth/register', userData);
    return data;
  },

  logout: async () => {
    await api.post('/auth/logout');
  },

  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

// Campaigns API
export const campaignsApi = {
  getAll: async (organizationId?: string) => {
    const { data } = await api.get('/campaigns', {
      params: { organizationId },
    });
    return data;
  },

  getById: async (id: string) => {
    const { data } = await api.get(`/campaigns/${id}`);
    return data;
  },

  create: async (campaignData: any) => {
    const { data } = await api.post('/campaigns', campaignData);
    return data;
  },

  update: async (id: string, campaignData: any) => {
    const { data } = await api.patch(`/campaigns/${id}`, campaignData);
    return data;
  },

  getStats: async (id: string) => {
    const { data } = await api.get(`/campaigns/${id}/stats`);
    return data;
  },
};

// Users API
export const usersApi = {
  getAll: async (campaignId: string, params?: {
    role?: string;
    status?: string;
    recruitedBy?: string;
    territoryId?: string;
    search?: string;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/users`, { params });
    return data;
  },

  getById: async (campaignId: string, userId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/users/${userId}`);
    return data;
  },

  create: async (campaignId: string, userData: any) => {
    const { data } = await api.post(`/campaigns/${campaignId}/users`, userData);
    return data;
  },

  update: async (campaignId: string, userId: string, userData: any) => {
    const { data } = await api.patch(`/campaigns/${campaignId}/users/${userId}`, userData);
    return data;
  },

  delete: async (campaignId: string, userId: string) => {
    const { data } = await api.delete(`/campaigns/${campaignId}/users/${userId}`);
    return data;
  },

  getSubordinates: async (campaignId: string, userId: string, maxDepth?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/users/${userId}/subordinates`, {
      params: { maxDepth },
    });
    return data;
  },

  getHierarchyTree: async (campaignId: string, userId: string, maxDepth?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/users/${userId}/hierarchy-tree`, {
      params: { maxDepth },
    });
    return data;
  },

  getStats: async (campaignId: string, userId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/users/${userId}/stats`);
    return data;
  },

  assignTerritories: async (campaignId: string, userId: string, territoryIds: string[]) => {
    const { data } = await api.post(`/campaigns/${campaignId}/users/assign-territories`, {
      userId,
      territoryIds,
    });
    return data;
  },
};

// Territories API
export const territoriesApi = {
  getAll: async (campaignId: string, params?: {
    type?: string;
    parentId?: string;
    search?: string;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/territories`, { params });
    return data;
  },

  getById: async (campaignId: string, territoryId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/territories/${territoryId}`);
    return data;
  },

  getTree: async (campaignId: string, rootId?: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/territories/tree`, {
      params: { rootId },
    });
    return data;
  },

  getStats: async (campaignId: string, territoryId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/territories/${territoryId}/stats`);
    return data;
  },

  create: async (campaignId: string, territoryData: any) => {
    const { data } = await api.post(`/campaigns/${campaignId}/territories`, territoryData);
    return data;
  },

  update: async (campaignId: string, territoryId: string, territoryData: any) => {
    const { data } = await api.patch(`/campaigns/${campaignId}/territories/${territoryId}`, territoryData);
    return data;
  },

  delete: async (campaignId: string, territoryId: string) => {
    const { data } = await api.delete(`/campaigns/${campaignId}/territories/${territoryId}`);
    return data;
  },

  importColombia: async (campaignId: string) => {
    const { data } = await api.post(`/campaigns/${campaignId}/territories/import/colombia`);
    return data;
  },

  getImportStats: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/territories/import/stats`);
    return data;
  },
};

// Activities API
export const activitiesApi = {
  getActivityTypes: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities/types`);
    return data;
  },

  getAll: async (campaignId: string, params?: {
    status?: string;
    activityTypeId?: string;
    userId?: string;
    territoryId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities`, { params });
    return data;
  },

  getById: async (campaignId: string, activityId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities/${activityId}`);
    return data;
  },

  create: async (campaignId: string, activityData: any) => {
    const { data } = await api.post(`/campaigns/${campaignId}/activities`, activityData);
    return data;
  },

  update: async (campaignId: string, activityId: string, activityData: any) => {
    const { data } = await api.patch(`/campaigns/${campaignId}/activities/${activityId}`, activityData);
    return data;
  },

  delete: async (campaignId: string, activityId: string) => {
    const { data } = await api.delete(`/campaigns/${campaignId}/activities/${activityId}`);
    return data;
  },

  approve: async (campaignId: string, activityId: string, action: 'APPROVE' | 'REJECT', rejectionReason?: string) => {
    const { data } = await api.post(`/campaigns/${campaignId}/activities/${activityId}/approve`, {
      action,
      rejectionReason,
    });
    return data;
  },

  getStats: async (campaignId: string, userId?: string, territoryId?: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities/stats`, {
      params: { userId, territoryId },
    });
    return data;
  },

  getPendingApprovals: async (campaignId: string, limit?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities/pending-approvals`, {
      params: { limit },
    });
    return data;
  },

  // ---- Evidencias (foto + geolocalización) ----

  uploadEvidence: async (
    campaignId: string,
    activityId: string,
    file: Blob,
    meta: { latitude?: number; longitude?: number; accuracy?: number; capturedAt?: string },
    onProgress?: (percent: number) => void,
  ) => {
    const form = new FormData();
    form.append('file', file, 'evidencia.jpg');
    if (meta.latitude !== undefined) form.append('latitude', String(meta.latitude));
    if (meta.longitude !== undefined) form.append('longitude', String(meta.longitude));
    if (meta.accuracy !== undefined) form.append('accuracy', String(meta.accuracy));
    if (meta.capturedAt) form.append('capturedAt', meta.capturedAt);

    const { data } = await api.post(
      `/campaigns/${campaignId}/activities/${activityId}/evidence`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
        },
      },
    );
    return data;
  },

  listEvidence: async (campaignId: string, activityId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/activities/${activityId}/evidence`);
    return data;
  },

  /** Descarga autenticada del archivo (Bearer vía interceptor) como Blob. */
  getEvidenceBlob: async (url: string) => {
    const { data } = await api.get<Blob>(url, { responseType: 'blob' });
    return data;
  },
};

// Social API (feed de comunidad y ligas)
export const socialApi = {
  getFeed: async (
    campaignId: string,
    params: { scope: 'network' | 'campaign'; cursor?: string; limit?: number },
  ) => {
    const { data } = await api.get(`/campaigns/${campaignId}/social/feed`, { params });
    return data;
  },

  toggleReaction: async (campaignId: string, feedItemId: string, type: string) => {
    const { data } = await api.post(
      `/campaigns/${campaignId}/social/feed/${feedItemId}/reactions`,
      { type },
    );
    return data;
  },

  createAnnouncement: async (campaignId: string, body: { text: string; pinHours?: number }) => {
    const { data } = await api.post(`/campaigns/${campaignId}/social/feed/announcements`, body);
    return data;
  },

  deleteItem: async (campaignId: string, feedItemId: string) => {
    await api.delete(`/campaigns/${campaignId}/social/feed/${feedItemId}`);
  },

  getMyLeague: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/social/leagues/me`);
    return data;
  },

  getTeams: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/social/leagues/teams`);
    return data;
  },
};

// Gamification API
export const gamificationApi = {
  // Progress & missions (engagement)
  getProgress: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/progress`);
    return data;
  },

  getMissions: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/missions`);
    return data;
  },

  // Profile
  getProfile: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/profile`);
    return data;
  },

  // Points
  getPointsHistory: async (campaignId: string, limit?: number, offset?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/points/history`, {
      params: { limit, offset },
    });
    return data;
  },

  getLeaderboard: async (campaignId: string, limit?: number, territoryId?: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/leaderboard`, {
      params: { limit, territoryId },
    });
    return data;
  },

  getRanking: async (campaignId: string, territoryId?: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/ranking`, {
      params: { territoryId },
    });
    return data;
  },

  // Ranks
  getRanks: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/ranks`);
    return data;
  },

  getRankDistribution: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/ranks/distribution`);
    return data;
  },

  getUsersByRank: async (campaignId: string, rankId: string, limit?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/ranks/${rankId}/users`, {
      params: { limit },
    });
    return data;
  },

  // Badges
  getBadges: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/badges`);
    return data;
  },

  getBadgeStats: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/badges/stats`);
    return data;
  },

  getMyBadges: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/badges/my-badges`);
    return data;
  },

  getBadgeProgress: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/gamification/badges/progress`);
    return data;
  },
};

// Analytics API
export const analyticsApi = {
  getOverview: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/overview`, { params: filters });
    return data;
  },

  getUserStats: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/users`, { params: filters });
    return data;
  },

  getActivityStats: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/activities`, { params: filters });
    return data;
  },

  getRecruitmentStats: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/recruitment`, { params: filters });
    return data;
  },

  getTerritoryStats: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/territories`, { params: filters });
    return data;
  },

  getUserGrowthTimeline: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/timeline/users`, { params: filters });
    return data;
  },

  getActivitiesTimeline: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/timeline/activities`, { params: filters });
    return data;
  },

  getPointsDistribution: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/points/distribution`, { params: filters });
    return data;
  },

  getLeaderboard: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }, limit?: number) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/leaderboard`, {
      params: { ...filters, limit },
    });
    return data;
  },

  getRecentActivities: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }, limit?: number) => {
    const { data} = await api.get(`/campaigns/${campaignId}/analytics/recent-activities`, {
      params: { ...filters, limit },
    });
    return data;
  },

  getActivitiesByCategory: async (campaignId: string, filters?: { dateFrom?: string; dateTo?: string; territoryId?: string; role?: string }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/analytics/activities/by-category`, { params: filters });
    return data;
  },
};

// Reports API
export const reportsApi = {
  getAvailableReports: async (campaignId: string) => {
    const { data } = await api.get(`/campaigns/${campaignId}/reports`);
    return data;
  },

  getActivitiesReport: async (campaignId: string, filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
    userIds?: string[];
    includeDetails?: boolean;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/reports/activities`, { params: filters });
    return data;
  },

  getUsersReport: async (campaignId: string, filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
    role?: string;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/reports/users`, { params: filters });
    return data;
  },

  getTerritoriesReport: async (campaignId: string, filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/reports/territories`, { params: filters });
    return data;
  },

  getGamificationReport: async (campaignId: string, filters?: {
    dateFrom?: string;
    dateTo?: string;
  }) => {
    const { data } = await api.get(`/campaigns/${campaignId}/reports/gamification`, { params: filters });
    return data;
  },

  exportActivitiesReport: async (campaignId: string, format: 'PDF' | 'EXCEL', filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
    userIds?: string[];
  }) => {
    const response = await api.get(`/campaigns/${campaignId}/reports/export/activities`, {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  },

  exportUsersReport: async (campaignId: string, format: 'PDF' | 'EXCEL', filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
    role?: string;
  }) => {
    const response = await api.get(`/campaigns/${campaignId}/reports/export/users`, {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  },

  exportTerritoriesReport: async (campaignId: string, format: 'PDF' | 'EXCEL', filters?: {
    dateFrom?: string;
    dateTo?: string;
    territoryId?: string;
  }) => {
    const response = await api.get(`/campaigns/${campaignId}/reports/export/territories`, {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  },

  exportGamificationReport: async (campaignId: string, format: 'PDF' | 'EXCEL', filters?: {
    dateFrom?: string;
    dateTo?: string;
  }) => {
    const response = await api.get(`/campaigns/${campaignId}/reports/export/gamification`, {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  },
};

export default api;
