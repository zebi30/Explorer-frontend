export interface ChallengeDto {
  id?: number;
  title: string;
  description: string;
  longitude: number;
  latitude: number;
  xp: number;
  status: 'Draft' | 'Active' | 'Archived';
  type: 'Social' | 'Location' | 'Misc' | 'Quiz';
  creatorId?: number;
  isCreatedByTourist?: boolean;
  imagePath?: string;
  activationRadiusMeters?: number;
  keyPointId?: number;
  isRequiredForSecret?: boolean;
}
