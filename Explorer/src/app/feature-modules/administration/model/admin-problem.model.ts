export interface AdminProblem {
  id: number;
  tourId: number;
  touristId: number;
  category: ProblemCategory;
  priority: ProblemPriority;
  description: string;
  reportedAt: string;
  status: ProblemStatus;
  deadlineAt?: string | null;
  resolvedAt?: string | null;
  isOverdue: boolean;
  resolutionFeedback?: ProblemResolutionFeedback;
  resolutionComment?: string | null;
  resolutionAt?: string | null;
}

export enum ProblemCategory {
  Technical = 0,
  Route = 1,
  Safety = 2,
  Other = 3
}

export enum ProblemPriority {
  Low = 0,
  Medium = 1,
  High = 2,
  Critical = 3
}

export enum ProblemStatus {
  Open = 0,
  Closed = 1,
  Penalized = 2
}

export enum ProblemResolutionFeedback {
  Pending = 0,
  ResolvedByTourist = 1,
  NotResolvedByTourist = 2
}
