export interface Activity {
  id: string;
  userId: string;
  activityTypeId: string;
  territoryId?: string;
  title: string;
  description?: string;
  status: ActivityStatus;
  points: number;
  evidence?: Record<string, any>;
  location?: {
    lat: number;
    lng: number;
  };
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
  rejectionReason?: string;
  approverId?: string;
  _count?: { evidences: number };
  evidences?: {
    id: string;
    duplicateOfId?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }[];
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  user?: {
    id: string;
    fullName: string;
    email: string;
  };
  activityType?: ActivityType;
  approver?: {
    id: string;
    fullName: string;
  };
  territory?: {
    id: string;
    name: string;
  };
}

export interface ActivityType {
  id: string;
  campaignId: string;
  code: string;
  name: string;
  description?: string;
  points: number;
  icon?: string;
  color?: string;
  requiresApproval: boolean;
  requiresEvidence: boolean;
  category?: string;
  isActive: boolean;
  /** Incentivos: la actividad aprobada genera puntos de trabajo */
  isPaidWork?: boolean;
  workPoints?: number;
  createdAt: Date;
  updatedAt: Date;
}

export enum ActivityStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  IN_REVIEW = 'IN_REVIEW',
}

export interface ActivityStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  inReview: number;
  totalPoints: number;
  byType: {
    activityType: ActivityType;
    count: number;
    totalPoints: number;
  }[];
}

export interface CreateActivityInput {
  activityTypeId: string;
  territoryId?: string;
  title: string;
  description?: string;
  evidence?: Record<string, any>;
  location?: {
    lat: number;
    lng: number;
  };
  latitude?: number;
  longitude?: number;
  locationAccuracy?: number;
}

export interface ActivityEvidence {
  id: string;
  activityId: string;
  type: 'PHOTO' | 'VIDEO';
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  capturedAt: string | null;
  duplicateOfId: string | null;
  createdAt: string;
  /** Ruta relativa a la API para la descarga autenticada. */
  url: string;
}

export interface UpdateActivityInput {
  title?: string;
  description?: string;
  evidence?: Record<string, any>;
  location?: {
    lat: number;
    lng: number;
  };
}
