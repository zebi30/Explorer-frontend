export interface LevelUpHistoryEntry {
  level: number;
  timestamp: string;
}

export interface TouristXpProfile {
  id: number;
  userId: number;
  currentXP: number;
  level: number;
  xpProgressInCurrentLevel: number;
  xpNeededForNextLevel: number;
  xpRequiredForNextLevel: number;
  canCreateEncounters: boolean;
  levelUpHistory: LevelUpHistoryEntry[];
}