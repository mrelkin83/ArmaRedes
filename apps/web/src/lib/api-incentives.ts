import { api } from './api';

export type IncentiveCategory = 'OPERATIONAL_SUPPORT' | 'PERFORMANCE_BONUS';
export type RedemptionStatus = 'PENDING' | 'APPROVED' | 'DELIVERED' | 'REJECTED' | 'CANCELLED';

export interface AgreementTemplate {
  id: string;
  version: number;
  title: string;
  body: string;
  active?: boolean;
  createdAt?: string;
}

export interface IncentivesStatus {
  enabled: boolean;
  blackoutActive: boolean;
  blackoutEnd: string | null;
  agreement: {
    required: boolean;
    activeTemplate: AgreementTemplate | null;
    myAcceptance: { id: string; version: number; acceptedAt: string; fullName: string } | null;
  };
  balance: number;
  monthUsedCOP: number;
  monthlyCapCOP: number;
  paidTaskTypes: { id: string; code: string; name: string; workPoints: number }[];
}

export interface IncentiveItem {
  id: string;
  name: string;
  description: string | null;
  category: IncentiveCategory;
  unitValueCOP: number;
  workPointsCost: number;
  stock: number | null;
  active: boolean;
}

export interface Redemption {
  id: string;
  itemName: string;
  category: IncentiveCategory;
  unitValueCOP: number;
  workPointsSpent: number;
  status: RedemptionStatus;
  requestedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  deliveredAt: string | null;
  deliveryNote: string | null;
  user?: { id: string; fullName: string };
}

export interface LedgerEntry {
  id: string;
  amount: number;
  balanceAfter: number;
  reason: 'VERIFIED_ACTIVITY' | 'REDEMPTION_HOLD' | 'REDEMPTION_REFUND' | 'ADJUSTMENT';
  note: string | null;
  createdAt: string;
}

export interface IncentiveSettings {
  id: string;
  enabled: boolean;
  legalReviewConfirmedAt: string | null;
  legalReviewConfirmedBy: string | null;
  monthlyCapCOP: number;
  blackoutStart: string | null;
  blackoutEnd: string | null;
}

export interface PaidTypeRow {
  id: string;
  code: string;
  name: string;
  category: string;
  requiresEvidence: boolean;
  isPaidWork: boolean;
  workPoints: number;
  paidWorkForbidden: boolean;
}

export interface AcceptInput {
  templateId: string;
  fullName: string;
  documentType: string;
  documentNumber: string;
  confirm: true;
}

export interface ItemInput {
  name: string;
  description?: string;
  category: IncentiveCategory;
  unitValueCOP: number;
  workPointsCost: number;
  stock?: number | null;
  active?: boolean;
}

const base = (campaignId: string) => `/campaigns/${campaignId}/incentives`;

/** Extrae un mensaje legible de un error de axios. */
export function incentivesErrorMessage(error: unknown, fallback = 'Ocurrió un error'): string {
  const msg = (error as any)?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join('. ');
  return typeof msg === 'string' && msg ? msg : fallback;
}

export const incentivesApi = {
  // Activista
  getStatus: async (c: string): Promise<IncentivesStatus> =>
    (await api.get(`${base(c)}/status`)).data,
  accept: async (c: string, input: AcceptInput) =>
    (await api.post(`${base(c)}/agreement/accept`, input)).data,
  revoke: async (c: string, reason?: string) =>
    (await api.post(`${base(c)}/agreement/revoke`, { reason })).data,
  getLedger: async (c: string): Promise<LedgerEntry[]> =>
    (await api.get(`${base(c)}/ledger`, { params: { limit: 50 } })).data,
  getCatalog: async (c: string): Promise<IncentiveItem[]> =>
    (await api.get(`${base(c)}/catalog`)).data,
  redeem: async (c: string, itemId: string): Promise<Redemption> =>
    (await api.post(`${base(c)}/redemptions`, { itemId })).data,
  getMine: async (c: string): Promise<Redemption[]> =>
    (await api.get(`${base(c)}/redemptions/mine`)).data,
  cancel: async (c: string, id: string) =>
    (await api.post(`${base(c)}/redemptions/${id}/cancel`)).data,

  // Admin
  getSettings: async (c: string): Promise<IncentiveSettings> =>
    (await api.get(`${base(c)}/settings`)).data,
  updateSettings: async (
    c: string,
    input: {
      enabled?: boolean;
      legalReviewConfirmed?: boolean;
      monthlyCapCOP?: number;
      blackoutStart?: string | null;
      blackoutEnd?: string | null;
    },
  ): Promise<IncentiveSettings> => (await api.put(`${base(c)}/settings`, input)).data,
  getTemplates: async (c: string): Promise<AgreementTemplate[]> =>
    (await api.get(`${base(c)}/agreement/templates`)).data,
  createTemplate: async (c: string, input: { title: string; body: string }) =>
    (await api.post(`${base(c)}/agreement/templates`, input)).data,
  getActivityTypes: async (c: string): Promise<PaidTypeRow[]> =>
    (await api.get(`${base(c)}/activity-types`)).data,
  setPaidWork: async (c: string, id: string, input: { isPaidWork: boolean; workPoints: number }) =>
    (await api.put(`${base(c)}/activity-types/${id}/paid-work`, input)).data,
  getCatalogAll: async (c: string): Promise<IncentiveItem[]> =>
    (await api.get(`${base(c)}/catalog/all`)).data,
  createItem: async (c: string, input: ItemInput) =>
    (await api.post(`${base(c)}/catalog`, input)).data,
  updateItem: async (c: string, id: string, input: Partial<ItemInput>) =>
    (await api.put(`${base(c)}/catalog/${id}`, input)).data,
  deleteItem: async (c: string, id: string) =>
    (await api.delete(`${base(c)}/catalog/${id}`)).data,
  getRedemptions: async (c: string, status?: RedemptionStatus): Promise<Redemption[]> =>
    (await api.get(`${base(c)}/redemptions`, { params: status ? { status } : {} })).data,
  review: async (
    c: string,
    id: string,
    action: 'approve' | 'reject' | 'deliver',
    note?: string,
  ) => (await api.post(`${base(c)}/redemptions/${id}/${action}`, { note })).data,

  /** Descarga un CSV vía axios (con el token) y dispara la descarga del navegador. */
  downloadCsv: async (
    c: string,
    kind: 'redemptions' | 'agreements',
    params: { from?: string; to?: string; status?: string },
  ) => {
    const res = await api.get(`${base(c)}/export/${kind}.csv`, {
      params,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = kind === 'redemptions' ? 'canjes.csv' : 'acuerdos.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export const formatCOP = (value: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
