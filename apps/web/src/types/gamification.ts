export interface GamificationProfile {
  points: PointsStats;
  rank: RankProgress;
  badges: UserBadge[];
  badgeProgress: BadgeProgress[];
}

export interface PointsStats {
  totalPoints: number;
  balance: number;
  rank: number;
  percentile: number;
  recentTransactions: PointsTransaction[];
}

export interface PointsTransaction {
  id: string;
  userId: string;
  amount: number;
  balance: number;
  type: PointsTransactionType;
  description: string;
  activityId?: string;
  activity?: {
    id: string;
    title: string;
  };
  metadata?: Record<string, any>;
  createdAt: Date;
}

export enum PointsTransactionType {
  ACTIVITY_COMPLETED = 'ACTIVITY_COMPLETED',
  RANK_BONUS = 'RANK_BONUS',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
  REWARD_REDEMPTION = 'REWARD_REDEMPTION',
}

export interface Rank {
  id: string;
  code: string;
  name: string;
  minPoints: number;
  maxPoints: number | null;
  color: string;
  icon?: string;
  order: number;
  benefits?: Record<string, any>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RankProgress {
  currentRank: Rank;
  nextRank: Rank | null;
  currentPoints: number;
  pointsToNextRank: number | null;
  progressPercentage: number;
  isMaxRank: boolean;
}

export interface RankDistribution {
  rank: Rank;
  userCount: number;
  percentage: number;
}

export interface Badge {
  id: string;
  campaignId: string;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  category: BadgeCategory;
  requirement: BadgeRequirement;
  rarity: BadgeRarity;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export enum BadgeCategory {
  NETWORK = 'NETWORK',
  ACTIVITY = 'ACTIVITY',
  CONSISTENCY = 'CONSISTENCY',
  SPECIAL = 'SPECIAL',
}

export enum BadgeRarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
}

export interface BadgeRequirement {
  type: BadgeRequirementType;
  count: number;
}

export enum BadgeRequirementType {
  RECRUITS = 'RECRUITS',
  DOOR_KNOCK = 'DOOR_KNOCK',
  EVENT_ORGANIZED = 'EVENT_ORGANIZED',
  SOCIAL_POST = 'SOCIAL_POST',
  STREAK = 'STREAK',
  FIRST_ACTIVITY = 'FIRST_ACTIVITY',
  TOTAL_ACTIVITIES = 'TOTAL_ACTIVITIES',
}

export interface UserBadge {
  id: string;
  userId: string;
  badgeId: string;
  badge: Badge;
  earnedAt: Date;
}

export interface BadgeProgress {
  badge: Badge;
  currentProgress: number;
  targetProgress: number;
  percentage: number;
  requirement: BadgeRequirement;
}

export interface LeaderboardEntry {
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  points: number;
  rank: Rank;
  position: number;
  badgeCount: number;
}

export interface UserRanking {
  position: number;
  totalUsers: number;
  percentile: number;
  pointsToNextPosition: number | null;
}
