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
  xpNeededForNextLevel: number; // How much more XP is needed
  xpRequiredForNextLevel: number; // Total XP required for next level
  canCreateEncounters: boolean;
  levelUpHistory: LevelUpHistoryEntry[];
}