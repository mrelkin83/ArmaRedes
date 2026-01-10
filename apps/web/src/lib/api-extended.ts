import { api } from './api';

// Rewards API
export const rewardsApi = {
  getAll: async (campaignId: string, type?: string, onlyActive?: boolean) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/rewards`, {
      params: { type, onlyActive },
    });
    return data;
  },

  getById: async (campaignId: string, rewardId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/rewards/${rewardId}`);
    return data;
  },

  create: async (campaignId: string, rewardData: any) => {
    const { data} = await api.post(`/v1/campaigns/${campaignId}/rewards`, rewardData);
    return data;
  },

  update: async (campaignId: string, rewardId: string, rewardData: any) => {
    const { data } = await api.patch(`/v1/campaigns/${campaignId}/rewards/${rewardId}`, rewardData);
    return data;
  },

  delete: async (campaignId: string, rewardId: string) => {
    const { data } = await api.delete(`/v1/campaigns/${campaignId}/rewards/${rewardId}`);
    return data;
  },

  getClaims: async (campaignId: string, status?: string, userId?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/rewards/claims`, {
      params: { status, userId },
    });
    return data;
  },

  claimReward: async (campaignId: string, rewardId: string, deliveryAddress?: string) => {
    const { data } = await api.post(`/v1/campaigns/${campaignId}/rewards/${rewardId}/claim`, {
      deliveryAddress,
    });
    return data;
  },

  updateClaim: async (campaignId: string, claimId: string, status: string, adminNotes?: string) => {
    const { data } = await api.patch(`/v1/campaigns/${campaignId}/rewards/claims/${claimId}`, {
      status,
      adminNotes,
    });
    return data;
  },

  getStats: async (campaignId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/rewards/stats`);
    return data;
  },
};

// Analytics API
export const analyticsApi = {
  getOverview: async (campaignId: string, dateFrom?: string, dateTo?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/overview`, {
      params: { dateFrom, dateTo },
    });
    return data;
  },

  getUserGrowth: async (campaignId: string, dateFrom?: string, dateTo?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/users/growth`, {
      params: { dateFrom, dateTo },
    });
    return data;
  },

  getUserDistribution: async (campaignId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/users/distribution`);
    return data;
  },

  getActivityTrends: async (campaignId: string, dateFrom?: string, dateTo?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/activities/trends`, {
      params: { dateFrom, dateTo },
    });
    return data;
  },

  getTopPerformers: async (campaignId: string, limit?: number, metric?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/top-performers`, {
      params: { limit, metric },
    });
    return data;
  },

  getTerritoryStats: async (campaignId: string, territoryId?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/territories`, {
      params: { territoryId },
    });
    return data;
  },

  getEngagement: async (campaignId: string, dateFrom?: string, dateTo?: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/analytics/engagement`, {
      params: { dateFrom, dateTo },
    });
    return data;
  },
};

// Audit API
export const auditApi = {
  getLogs: async (campaignId: string, params?: {
    userId?: string;
    action?: string;
    resource?: string;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
    offset?: number;
  }) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/audit`, { params });
    return data;
  },

  getByResource: async (campaignId: string, resource: string, resourceId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/audit/${resource}/${resourceId}`);
    return data;
  },

  getUserActivity: async (campaignId: string, userId: string, limit?: number) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/audit/users/${userId}`, {
      params: { limit },
    });
    return data;
  },

  getStats: async (campaignId: string) => {
    const { data } = await api.get(`/v1/campaigns/${campaignId}/audit/stats`);
    return data;
  },
};

// Electoral API
export const electoralApi = {
  // Posts
  getPosts: async (territoryId?: string) => {
    const { data } = await api.get('/v1/electoral/posts', {
      params: { territoryId },
    });
    return data;
  },

  getPost: async (postId: string) => {
    const { data } = await api.get(`/v1/electoral/posts/${postId}`);
    return data;
  },

  createPost: async (postData: any) => {
    const { data } = await api.post('/v1/electoral/posts', postData);
    return data;
  },

  updatePost: async (postId: string, postData: any) => {
    const { data } = await api.patch(`/v1/electoral/posts/${postId}`, postData);
    return data;
  },

  deletePost: async (postId: string) => {
    const { data } = await api.delete(`/v1/electoral/posts/${postId}`);
    return data;
  },

  // Witnesses
  getWitnesses: async (postId?: string) => {
    const { data } = await api.get('/v1/electoral/witnesses', {
      params: { postId },
    });
    return data;
  },

  createWitness: async (witnessData: any) => {
    const { data } = await api.post('/v1/electoral/witnesses', witnessData);
    return data;
  },

  deleteWitness: async (witnessId: string) => {
    const { data } = await api.delete(`/v1/electoral/witnesses/${witnessId}`);
    return data;
  },

  // Incidents
  getIncidents: async (postId?: string, status?: string) => {
    const { data } = await api.get('/v1/electoral/incidents', {
      params: { postId, status },
    });
    return data;
  },

  createIncident: async (incidentData: any) => {
    const { data } = await api.post('/v1/electoral/incidents', incidentData);
    return data;
  },

  updateIncident: async (incidentId: string, incidentData: any) => {
    const { data } = await api.patch(`/v1/electoral/incidents/${incidentId}`, incidentData);
    return data;
  },

  updateIncidentStatus: async (incidentId: string, status: string) => {
    const { data } = await api.patch(`/v1/electoral/incidents/${incidentId}/status`, { status });
    return data;
  },
};

// Network API
export const networkApi = {
  addRecruit: async (recruiterId: string, recruitedId: string) => {
    const { data } = await api.post('/v1/network/recruits', { recruiterId, recruitedId });
    return data;
  },

  getDirectRecruits: async (userId: string) => {
    const { data } = await api.get(`/v1/network/users/${userId}/direct-recruits`);
    return data;
  },

  getDownline: async (userId: string, maxDepth?: number) => {
    const { data } = await api.get(`/v1/network/users/${userId}/downline`, {
      params: { maxDepth },
    });
    return data;
  },

  getUpline: async (userId: string) => {
    const { data } = await api.get(`/v1/network/users/${userId}/upline`);
    return data;
  },

  getStats: async (userId: string) => {
    const { data } = await api.get(`/v1/network/users/${userId}/stats`);
    return data;
  },

  getTree: async (userId: string, maxDepth?: number) => {
    const { data } = await api.get(`/v1/network/users/${userId}/tree`, {
      params: { maxDepth },
    });
    return data;
  },
};
