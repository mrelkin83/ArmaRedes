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
  rejectionReason?: string;
  approverId?: string;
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
