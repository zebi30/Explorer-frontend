export interface Problem {
  id?: number;
  tourId: number;
  touristId?: number;
  category: ProblemCategory;
  priority: ProblemPriority;
  description: string;
  reportedAt: Date;  
  status?: ProblemStatus;
  resolutionFeedback?: ProblemResolutionFeedback;
  resolutionComment?: string | null;
  resolutionAt?: Date | null;
}

export enum ProblemCategory {
  BOOKING = 0,
  ITINERARY = 1,
  GUIDE = 2,
  TRANSPORTATION = 3,
  OTHER = 4
}

export enum ProblemPriority {
  LOW = 0,
  MEDIUM = 1,
  HIGH = 2,
  CRITICAL = 3
}

export enum ProblemResolutionFeedback {
  Pending = 0,
  ResolvedByTourist = 1,
  NotResolvedByTourist = 2
}

export enum ProblemStatus {
  Open = 0,
  Closed = 1,
  Penalized = 2
}
