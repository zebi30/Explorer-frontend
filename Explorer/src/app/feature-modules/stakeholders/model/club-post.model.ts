export interface ClubPost {
  id?: number;
  authorId: number;
  clubId: number;
  text: string;
  resourceId?: number;
  resourceType?: ResourceType;
  createdAt: Date;
  updatedAt?: Date;
  authorUsername?: string;
  authorProfilePicture?: string;
}

export enum ResourceType {
  TOUR = 0,
  BLOG = 1,
}