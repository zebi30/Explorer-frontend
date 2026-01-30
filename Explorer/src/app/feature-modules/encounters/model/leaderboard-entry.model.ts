// src/app/feature-modules/encounters/model/leaderboard-entry.model.ts

export interface LeaderboardEntry {
  id: number;
  userId: number;
  username: string;
  totalXP: number;
  completedChallenges: number;
  completedTours: number;
  adventureCoins: number;
  currentRank: number;
  lastUpdated: Date;
  clubId?: number | null;
}

export interface ClubLeaderboard {
  id: number;
  clubId: number;
  clubName: string;
  totalXP: number;
  totalCompletedChallenges: number;
  totalCompletedTours: number;
  totalAdventureCoins: number;
  memberCount: number;
  currentRank: number;
  lastUpdated: Date;
}

export interface UpdateLeaderboardStats {
  userId: number;
  xpGained: number;
  challengesCompleted: number;
  toursCompleted: number;
  coinsEarned: number;
}

export interface PagedResult<T> {
  results: T[];
  totalCount: number;
}