import { ChallengeDto } from '../challenge.model';

export interface SocialEncounterDto {
  id?: number;
  challengeId: number;
  requiredPeople: number;
  radiusMeters: number;
}

export interface ActivateSocialEncounterRequest {
  currentLatitude: number;
  currentLongitude: number;
}

export interface ActivateSocialEncounterResponse {
  success: boolean;
  message: string;
  currentActiveCount: number;
  requiredPeople: number;
  isWithinRadius: boolean;
  isCompleted?: boolean;
  xpAwarded?: number;
  profile?: TouristXpProfileDto;
}

export interface SocialEncounterHeartbeatRequest {
  currentLatitude: number;
  currentLongitude: number;
}

export interface SocialEncounterHeartbeatResponse {
  success: boolean;
  message: string;
  currentActiveCount: number;
  requiredPeople: number;
  isCompleted: boolean;
  stillInRadius: boolean;
  xpAwarded?: number;
  profile?: TouristXpProfileDto;
}

export interface DeactivateSocialEncounterResponse {
  success: boolean;
  message: string;
}

export interface TouristXpProfileDto {
  id: number;
  userId: number;
  currentXP: number;
  level: number;
  xpProgressInCurrentLevel: number;
  xpNeededForNextLevel: number;
  xpRequiredForNextLevel: number;
  canCreateEncounters: boolean;
  levelUpHistory: LevelUpRecordDto[]; 
}
export interface LevelUpRecordDto {
  level: number;
  timestamp: string; // Backend šalje kao ISO string
}

export interface ActiveChallengesResponse {
  availableChallenges: ChallengeDto[];
  completedChallengeIds: number[];
}