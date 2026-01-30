export enum TourExecutionStatus {
  Active = 0,
  Completed = 1,
  Abandoned = 2
}

export interface TrackPoint {
  latitude: number;
  longitude: number;
  timestamp?: Date;
}

export interface ExecutionKeyPoint {
  keyPointId: number;
  arrivedAt?: Date;
  completed: boolean;
}

export interface TourExecution {
  id?: number;
  tourId: number;
  touristId: number;
  status: TourExecutionStatus;
  startTime: Date;
  endTime?: Date;
  initialPosition: TrackPoint;
  executionKeyPoints: ExecutionKeyPoint[];
  lastActivity: Date;
}

export interface TourExecutionStart {
  tourId: number;
  latitude: number;
  longitude: number;
}

export interface KeyPointDto {
  id: number;
  tourId: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  imagePath: string;
  secret: string;
}

export interface TourExecutionStartResultDto {
  tourExecutionId: number;
  tourId: number;
  touristId: number;
  status: string;
  startTime: string;
  initialPosition: TrackPoint;
  firstKeyPoint: KeyPointDto | null;
  routeToFirstKeyPoint: TrackPoint[];
}

export interface TourExecutionResultDto {
  tourExecutionId: number;
  tourId: number;
  touristId: number;
  status: 'active' | 'completed' | 'abandoned';
  startTime: string;
  endTime: string | null;
  lastActivity: string;
  progressPercentage: number;
}

// Legacy interface - možda će biti potreban kasnije
export interface TourExecutionResponse {
  execution: TourExecution;
  firstKeyPoint?: KeyPointDto;
  pathToFirstKeyPoint?: TrackPoint[];
}

// Progress Tracking DTOs (Osoba 2)
export interface CheckProgressDto {
  latitude: number;
  longitude: number;
}

export interface CompletedKeyPointDto {
  keyPointId: number;
  keyPointName: string;
  completedAt: string;
  unlockedSecret: string;
}

export interface NextKeyPointDto {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
}

export interface ProgressResponseDto {
  keyPointCompleted: boolean;
  completedKeyPoint: CompletedKeyPointDto | null;
  progressPercentage: number;
  nextKeyPoint: NextKeyPointDto | null;
  lastActivity: string;
  allCompletedKeyPoints?: CompletedKeyPointDto[];
  hasAvailableChallenges?: boolean;
  availableChallengeIds?: number[];
}

export interface UnlockedSecretsDto {
  secrets: SecretDto[];
}

export interface SecretDto {
  keyPointId: number;
  keyPointName: string;
  secret: string;
  unlockedAt: string;
} 

export interface RecentTourExecution {
  tourExecutionId: number;
  tourId: number;
  tourName: string;
  tourDescription?: string | null;
  touristId: number;
  status: 'active' | 'completed' | 'abandoned' | string;
  startTime: string;
  endTime?: string | null;
  lastActivity: string;
  progressPercentage: number;
  firstKeyPoint?: {
    id: number;
    tourId: number;
    name: string;
    description?: string;
    latitude: number;
    longitude: number;
    imagePath?: string;
    secret?: string;
    isPublic?: boolean;
    publicRequestId?: any | null;
  } | null;
  imageUrl?: string | null;
}
