import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// 🔴 CONTRATO TÉCNICO: Tipos de invitaciones genealógicas
export type InvitationChannel = 'WHATSAPP' | 'SMS' | 'EMAIL' | 'LINK' | 'QR';
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export interface Invitation {
  id: string;
  inviterId: string;
  channel: InvitationChannel;
  uniqueLink: string;
  fullLink?: string;
  qrCode?: string;
  message?: string;
  status: InvitationStatus;
  acceptedByUserId?: string;
  acceptedBy?: {
    id: string;
    fullName: string;
    email: string;
    createdAt: string;
  };
  acceptedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  inviter?: {
    id: string;
    fullName: string;
    role: string;
  };
}

export interface InvitationStats {
  total: number;
  pending: number;
  accepted: number;
  expired: number;
  conversionRate: number;
}

export interface CreateWhatsAppInvitationDto {
  customMessage?: string;
  expiresAt?: string;
}

export interface WhatsAppInvitationResponse {
  invitation: Invitation;
  whatsappUrl: string;
  qrCode: string;
  message: string;
}

export interface MyInvitationsResponse {
  invitations: Invitation[];
  stats: InvitationStats;
}

// API Functions
export const invitationsApi = {
  /**
   * 🔴 CONTRATO TÉCNICO: Crear invitación por WhatsApp
   * Genera enlace genealógico único y QR code
   */
  createWhatsAppInvitation: async (
    dto: CreateWhatsAppInvitationDto = {}
  ): Promise<WhatsAppInvitationResponse> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.post<WhatsAppInvitationResponse>(
      `${API_URL}/invitations/whatsapp`,
      dto,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  },

  /**
   * Obtener invitaciones del usuario actual
   */
  getMyInvitations: async (filters?: {
    status?: InvitationStatus;
    channel?: InvitationChannel;
  }): Promise<MyInvitationsResponse> => {
    const token = localStorage.getItem('access_token');
    const params = new URLSearchParams();

    if (filters?.status) params.append('status', filters.status);
    if (filters?.channel) params.append('channel', filters.channel);

    const response = await axios.get<MyInvitationsResponse>(
      `${API_URL}/invitations/my-invitations?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  },

  /**
   * Obtener invitación por token (público)
   */
  getInvitationByToken: async (
    token: string,
    campaignId: string
  ): Promise<Invitation> => {
    const response = await axios.get<Invitation>(
      `${API_URL}/invitations/token/${token}?campaignId=${campaignId}`
    );
    return response.data;
  },

  /**
   * Revocar invitación
   */
  revokeInvitation: async (invitationId: string): Promise<Invitation> => {
    const token = localStorage.getItem('access_token');
    const response = await axios.patch<Invitation>(
      `${API_URL}/invitations/${invitationId}/revoke`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  },
};
