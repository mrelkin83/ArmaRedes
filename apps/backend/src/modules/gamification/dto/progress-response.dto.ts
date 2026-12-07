export interface RankSummaryDto {
  id: string;
  name: string;
  color: string;
  minPoints: number;
}

export interface StreakSummaryDto {
  current: number;
  longest: number;
  freezes: number;
  activeToday: boolean;
}

export interface ProgressResponseDto {
  points: number;
  rank: RankSummaryDto | null;
  nextRank: RankSummaryDto | null;
  pointsToNext: number;
  /** 0-100 */
  progressPct: number;
  streak: StreakSummaryDto;
}
