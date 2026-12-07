import { api } from './api';

export interface ReferralLink {
  code: string;
  url: string;
}

export interface ReferralStats {
  joined: number;
  joinedThisWeek: number;
}

export interface ReferralPublicInfo {
  inviterFirstName: string;
  campaignName: string;
  campaignId: string;
}

export interface ReferralRegisterInput {
  fullName: string;
  phone: string;
  documentType: string;
  documentNumber: string;
  email?: string;
  password: string;
  acceptsDataPolicy: boolean;
}

export interface ReferralRegisterResult {
  accessToken?: string;
  refreshToken?: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    campaignId?: string;
  };
}

export const shareApi = {
  getMyLink: async (campaignId: string): Promise<ReferralLink> => {
    const { data } = await api.get(`/campaigns/${campaignId}/invitations/my-link`);
    return data;
  },
  getMyLinkStats: async (campaignId: string): Promise<ReferralStats> => {
    const { data } = await api.get(`/campaigns/${campaignId}/invitations/my-link/stats`);
    return data;
  },
  getReferralInfo: async (code: string): Promise<ReferralPublicInfo> => {
    const { data } = await api.get(`/public/referrals/${encodeURIComponent(code)}`);
    return data;
  },
  registerWithReferral: async (
    code: string,
    input: ReferralRegisterInput
  ): Promise<ReferralRegisterResult> => {
    const { data } = await api.post(`/public/referrals/${encodeURIComponent(code)}/register`, input);
    return data;
  },
};
