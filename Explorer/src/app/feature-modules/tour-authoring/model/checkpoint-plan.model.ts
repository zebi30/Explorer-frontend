export interface CheckpointPlan {
  id?: number; // Optional, as backend assigns ID on creation
  userId?: number; // Optional, might not be needed for all frontend interactions
  plannerId: number; // Corresponds to PlannerItemId in backend
  keyPointId: number | null; // Corresponds to KeyPointId, can be null for "Self point"
  plannedAt: Date;
  durationInMinutes?: number;
}
