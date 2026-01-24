import { TouristXpProfile } from './tourist-xp-profile.model';

export interface EncounterCompletionRequest {
  challengeId: number;
  currentLatitude: number;
  currentLongitude: number;
}

export interface EncounterCompletionResponse {
  success: boolean;
  message: string;
  xpAwarded: number;
  leveledUp: boolean;
  newLevel: number | null;
  profile: TouristXpProfile | null;
}

export interface ActiveChallengesResponse {
  availableChallenges: import('../challenge.model').ChallengeDto[];
  completedChallengeIds: number[];
}
