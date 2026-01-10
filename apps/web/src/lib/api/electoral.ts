// Electoral Module API Services
// All API calls for voting centers, witnesses, check-ins, and results

import { api } from '../api';
import {
  VotingCenter,
  ElectoralPost,
  ElectoralWitness,
  WitnessCheckIn,
  ElectoralResult,
  CreateVotingCenterDto,
  UpdateVotingCenterDto,
  CreateElectoralPostDto,
  UpdateElectoralPostDto,
  CreateWitnessDto,
  UpdateWitnessDto,
  CreateCheckInDto,
  CreateCheckOutDto,
  CreateElectoralResultDto,
  UpdateElectoralResultDto,
  VotingCenterFilters,
  WitnessFilters,
  ElectoralResultFilters,
} from '@/types/electoral';

const VOTING_CENTERS_BASE = '/electoral/voting-centers';
const POSTS_BASE = '/electoral/posts';
const WITNESSES_BASE = '/electoral/witnesses';
const RESULTS_BASE = '/electoral/results';

// ==================== VOTING CENTERS ====================

export const votingCentersApi = {
  async getAll(filters?: VotingCenterFilters): Promise<VotingCenter[]> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.municipality) params.append('municipality', filters.municipality);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.territoryId) params.append('territoryId', filters.territoryId);

    const { data } = await api.get<VotingCenter[]>(
      `${VOTING_CENTERS_BASE}?${params.toString()}`
    );
    return data;
  },

  async getById(id: string): Promise<VotingCenter> {
    const { data } = await api.get<VotingCenter>(`${VOTING_CENTERS_BASE}/${id}`);
    return data;
  },

  async create(dto: CreateVotingCenterDto): Promise<VotingCenter> {
    const { data } = await api.post<VotingCenter>(VOTING_CENTERS_BASE, dto);
    return data;
  },

  async update(id: string, dto: UpdateVotingCenterDto): Promise<VotingCenter> {
    const { data } = await api.patch<VotingCenter>(`${VOTING_CENTERS_BASE}/${id}`, dto);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${VOTING_CENTERS_BASE}/${id}`);
  },

  async getPosts(votingCenterId: string): Promise<ElectoralPost[]> {
    const { data } = await api.get<ElectoralPost[]>(
      `${VOTING_CENTERS_BASE}/${votingCenterId}/posts`
    );
    return data;
  },

  async getWitnesses(votingCenterId: string): Promise<ElectoralWitness[]> {
    const { data } = await api.get<ElectoralWitness[]>(
      `${VOTING_CENTERS_BASE}/${votingCenterId}/witnesses`
    );
    return data;
  },
};

// ==================== ELECTORAL POSTS ====================

export const electoralPostsApi = {
  async getAll(): Promise<ElectoralPost[]> {
    const { data } = await api.get<ElectoralPost[]>(POSTS_BASE);
    return data;
  },

  async getById(id: string): Promise<ElectoralPost> {
    const { data } = await api.get<ElectoralPost>(`${POSTS_BASE}/${id}`);
    return data;
  },

  async create(dto: CreateElectoralPostDto): Promise<ElectoralPost> {
    const { data } = await api.post<ElectoralPost>(POSTS_BASE, dto);
    return data;
  },

  async update(id: string, dto: UpdateElectoralPostDto): Promise<ElectoralPost> {
    const { data } = await api.patch<ElectoralPost>(`${POSTS_BASE}/${id}`, dto);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${POSTS_BASE}/${id}`);
  },

  async getWitnesses(postId: string): Promise<ElectoralWitness[]> {
    const { data } = await api.get<ElectoralWitness[]>(`${POSTS_BASE}/${postId}/witnesses`);
    return data;
  },

  async getResults(postId: string): Promise<ElectoralResult[]> {
    const { data } = await api.get<ElectoralResult[]>(`${POSTS_BASE}/${postId}/results`);
    return data;
  },
};

// ==================== WITNESSES ====================

export const witnessesApi = {
  async getAll(filters?: WitnessFilters): Promise<ElectoralWitness[]> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.votingCenterId) params.append('votingCenterId', filters.votingCenterId);
    if (filters?.userId) params.append('userId', filters.userId);

    const { data } = await api.get<ElectoralWitness[]>(`${WITNESSES_BASE}?${params.toString()}`);
    return data;
  },

  async getById(id: string): Promise<ElectoralWitness> {
    const { data } = await api.get<ElectoralWitness>(`${WITNESSES_BASE}/${id}`);
    return data;
  },

  async getMyAssignment(): Promise<ElectoralWitness | null> {
    try {
      const { data } = await api.get<ElectoralWitness>(`${WITNESSES_BASE}/my-assignment`);
      return data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async create(dto: CreateWitnessDto): Promise<ElectoralWitness> {
    const { data } = await api.post<ElectoralWitness>(WITNESSES_BASE, dto);
    return data;
  },

  async update(id: string, dto: UpdateWitnessDto): Promise<ElectoralWitness> {
    const { data } = await api.patch<ElectoralWitness>(`${WITNESSES_BASE}/${id}`, dto);
    return data;
  },

  async confirmAssignment(id: string): Promise<ElectoralWitness> {
    const { data } = await api.post<ElectoralWitness>(`${WITNESSES_BASE}/${id}/confirm`);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${WITNESSES_BASE}/${id}`);
  },

  async getCheckIns(witnessId: string): Promise<WitnessCheckIn[]> {
    const { data } = await api.get<WitnessCheckIn[]>(`${WITNESSES_BASE}/${witnessId}/checkins`);
    return data;
  },

  async getCurrentCheckIn(witnessId: string): Promise<WitnessCheckIn | null> {
    try {
      const { data } = await api.get<WitnessCheckIn>(
        `${WITNESSES_BASE}/${witnessId}/checkins/current`
      );
      return data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async checkIn(witnessId: string, dto: CreateCheckInDto): Promise<WitnessCheckIn> {
    const { data } = await api.post<WitnessCheckIn>(
      `${WITNESSES_BASE}/${witnessId}/checkin`,
      dto
    );
    return data;
  },

  async checkOut(witnessId: string, dto: CreateCheckOutDto): Promise<WitnessCheckIn> {
    const { data } = await api.post<WitnessCheckIn>(
      `${WITNESSES_BASE}/${witnessId}/checkout`,
      dto
    );
    return data;
  },
};

// ==================== ELECTORAL RESULTS ====================

export const electoralResultsApi = {
  async getAll(filters?: ElectoralResultFilters): Promise<ElectoralResult[]> {
    const params = new URLSearchParams();
    if (filters?.electoralPostId) params.append('electoralPostId', filters.electoralPostId);
    if (filters?.votingCenterId) params.append('votingCenterId', filters.votingCenterId);
    if (filters?.verified !== undefined) params.append('verified', String(filters.verified));

    const { data } = await api.get<ElectoralResult[]>(`${RESULTS_BASE}?${params.toString()}`);
    return data;
  },

  async getById(id: string): Promise<ElectoralResult> {
    const { data } = await api.get<ElectoralResult>(`${RESULTS_BASE}/${id}`);
    return data;
  },

  async create(dto: CreateElectoralResultDto): Promise<ElectoralResult> {
    const { data } = await api.post<ElectoralResult>(RESULTS_BASE, dto);
    return data;
  },

  async update(id: string, dto: UpdateElectoralResultDto): Promise<ElectoralResult> {
    const { data } = await api.patch<ElectoralResult>(`${RESULTS_BASE}/${id}`, dto);
    return data;
  },

  async verify(id: string): Promise<ElectoralResult> {
    const { data } = await api.post<ElectoralResult>(`${RESULTS_BASE}/${id}/verify`);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${RESULTS_BASE}/${id}`);
  },

  async uploadE14Photo(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await api.post<{ url: string }>(`${RESULTS_BASE}/upload-e14`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};

// ==================== AGGREGATED EXPORTS ====================

export const electoralApi = {
  votingCenters: votingCentersApi,
  posts: electoralPostsApi,
  witnesses: witnessesApi,
  results: electoralResultsApi,
};
