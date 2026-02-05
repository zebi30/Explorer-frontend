export interface HiddenLocationAttempt {
  id: number;
  userId: number;
  challengeId: number;
  startedAt: string;
  completedAt: string | null;
  isSuccessful: boolean;
  secondsInRadius: number;
  lastPositionUpdate: string;
}

export interface StartHiddenLocationRequest {
  challengeId: number;
  userLatitude: number;
  userLongitude: number;
}

export interface UpdateProgressRequest {
  attemptId: number;
  userLatitude: number;
  userLongitude: number;
}

export interface ProgressResponse {
  attemptId: number;
  secondsInRadius: number;
  isSuccessful: boolean;
  isInRadius: boolean;
  distanceToTarget: number;
  xpAwarded?: number;
  leveledUp?: boolean;
  newLevel?: number;
}
