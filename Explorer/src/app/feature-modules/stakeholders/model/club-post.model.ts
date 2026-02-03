export interface ClubPost {
  id?: number;
  authorId: number;
  clubId: number;
  text: string;
  resourceId?: number;
  resourceType?: ResourceType;
  createdAt: Date;
  updatedAt?: Date;
}

export enum ResourceType {
  TOUR = 0,
  BLOG = 1,
}