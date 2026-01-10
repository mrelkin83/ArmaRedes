// Electoral Module Types
// Matches backend Prisma schema for type safety

// ==================== ENUMS ====================

export enum WitnessType {
  MESA = 'MESA',
  MOVIL = 'MOVIL',
  REEMPLAZO = 'REEMPLAZO',
}

export enum WitnessStatus {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  RECHAZADO = 'RECHAZADO',
  ASISTIO = 'ASISTIO',
  NO_ASISTIO = 'NO_ASISTIO',
}

export enum VotingCenterType {
  URBANO = 'URBANO',
  RURAL = 'RURAL',
}

// ==================== LABELS ====================

export const WITNESS_TYPE_LABELS: Record<WitnessType, string> = {
  [WitnessType.MESA]: 'Testigo de Mesa',
  [WitnessType.MOVIL]: 'Testigo Móvil',
  [WitnessType.REEMPLAZO]: 'Testigo de Reemplazo',
};

export const WITNESS_STATUS_LABELS: Record<WitnessStatus, string> = {
  [WitnessStatus.PENDIENTE]: 'Pendiente',
  [WitnessStatus.CONFIRMADO]: 'Confirmado',
  [WitnessStatus.RECHAZADO]: 'Rechazado',
  [WitnessStatus.ASISTIO]: 'Asistió',
  [WitnessStatus.NO_ASISTIO]: 'No Asistió',
};

export const VOTING_CENTER_TYPE_LABELS: Record<VotingCenterType, string> = {
  [VotingCenterType.URBANO]: 'Centro Urbano',
  [VotingCenterType.RURAL]: 'Centro Rural',
};

// ==================== INTERFACES ====================

export interface VotingCenter {
  id: string;
  name: string;
  code: string;
  type: VotingCenterType;
  address: string;
  latitude?: number;
  longitude?: number;
  municipality: string;
  department: string;
  territoryId?: string;
  territory?: {
    id: string;
    name: string;
    type: string;
  };
  totalPosts: number;
  totalVoters: number;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  _count?: {
    posts: number;
    witnesses: number;
  };
}

export interface ElectoralPost {
  id: string;
  votingCenterId: string;
  votingCenter?: VotingCenter;
  postNumber: string;
  totalVoters: number;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  _count?: {
    witnesses: number;
    checkins: number;
    results: number;
  };
}

export interface ElectoralWitness {
  id: string;
  userId: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    avatar?: string;
  };
  votingCenterId: string;
  votingCenter?: VotingCenter;
  electoralPostId?: string;
  electoralPost?: ElectoralPost;
  type: WitnessType;
  status: WitnessStatus;
  assignedAt: string;
  confirmedAt?: string;
  notes?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
}

export interface WitnessCheckIn {
  id: string;
  witnessId: string;
  witness?: ElectoralWitness;
  electoralPostId: string;
  electoralPost?: ElectoralPost;
  checkInAt: string;
  checkOutAt?: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
  checkOutNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ElectoralResult {
  id: string;
  electoralPostId: string;
  electoralPost?: ElectoralPost;
  reportedBy: string;
  reportedByUser?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  totalVotes: number;
  blankVotes: number;
  nullVotes: number;
  results: Record<string, number>; // { "candidate_id": votes }
  e14Photos?: string[]; // Array of photo URLs
  notes?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== DTOs ====================

export interface CreateVotingCenterDto {
  name: string;
  code: string;
  type: VotingCenterType;
  address: string;
  latitude?: number;
  longitude?: number;
  municipality: string;
  department: string;
  territoryId?: string;
  totalPosts: number;
  totalVoters: number;
  metadata?: any;
}

export interface UpdateVotingCenterDto {
  name?: string;
  code?: string;
  type?: VotingCenterType;
  address?: string;
  latitude?: number;
  longitude?: number;
  municipality?: string;
  department?: string;
  territoryId?: string;
  totalPosts?: number;
  totalVoters?: number;
  metadata?: any;
}

export interface CreateElectoralPostDto {
  votingCenterId: string;
  postNumber: string;
  totalVoters: number;
  metadata?: any;
}

export interface UpdateElectoralPostDto {
  votingCenterId?: string;
  postNumber?: string;
  totalVoters?: number;
  metadata?: any;
}

export interface CreateWitnessDto {
  userId: string;
  votingCenterId: string;
  electoralPostId?: string;
  type: WitnessType;
  status?: WitnessStatus;
  notes?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  metadata?: any;
}

export interface UpdateWitnessDto {
  userId?: string;
  votingCenterId?: string;
  electoralPostId?: string;
  type?: WitnessType;
  status?: WitnessStatus;
  notes?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  metadata?: any;
}

export interface CreateCheckInDto {
  electoralPostId: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface CreateCheckOutDto {
  latitude?: number;
  longitude?: number;
  checkOutNotes?: string;
}

export interface CreateElectoralResultDto {
  electoralPostId: string;
  totalVotes: number;
  blankVotes: number;
  nullVotes: number;
  results: Record<string, number>; // { "candidate_id": votes }
  e14Photos?: string[];
  notes?: string;
}

export interface UpdateElectoralResultDto {
  totalVotes?: number;
  blankVotes?: number;
  nullVotes?: number;
  results?: Record<string, number>;
  e14Photos?: string[];
  notes?: string;
}

// ==================== FILTERS ====================

export interface VotingCenterFilters {
  type?: VotingCenterType;
  municipality?: string;
  department?: string;
  territoryId?: string;
}

export interface WitnessFilters {
  type?: WitnessType;
  status?: WitnessStatus;
  votingCenterId?: string;
  userId?: string;
}

export interface ElectoralResultFilters {
  electoralPostId?: string;
  votingCenterId?: string;
  verified?: boolean;
}

// ==================== HELPERS ====================

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
}

export interface CheckInFormData {
  electoralPostId: string;
  geoLocation?: GeoLocation;
  notes: string;
}

export interface CheckOutFormData {
  geoLocation?: GeoLocation;
  checkOutNotes: string;
}

export interface ResultsFormData {
  electoralPostId: string;
  totalVotes: number;
  blankVotes: number;
  nullVotes: number;
  candidateVotes: Array<{
    candidateId: string;
    candidateName: string;
    votes: number;
  }>;
  e14Photos: File[];
  notes: string;
}

// Status color helpers
export const WITNESS_STATUS_COLORS: Record<WitnessStatus, string> = {
  [WitnessStatus.PENDIENTE]: 'bg-yellow-100 text-yellow-800',
  [WitnessStatus.CONFIRMADO]: 'bg-blue-100 text-blue-800',
  [WitnessStatus.RECHAZADO]: 'bg-red-100 text-red-800',
  [WitnessStatus.ASISTIO]: 'bg-green-100 text-green-800',
  [WitnessStatus.NO_ASISTIO]: 'bg-gray-100 text-gray-800',
};

export const WITNESS_TYPE_COLORS: Record<WitnessType, string> = {
  [WitnessType.MESA]: 'bg-purple-100 text-purple-800',
  [WitnessType.MOVIL]: 'bg-indigo-100 text-indigo-800',
  [WitnessType.REEMPLAZO]: 'bg-orange-100 text-orange-800',
};
