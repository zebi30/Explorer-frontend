export enum ProfileResourceType {
  Tour = 0,
  Blog = 1
}

export interface ProfilePost {
  id: number;
  authorId: number;
  text: string;
  resourceId?: number | null;
  resourceType?: ProfileResourceType | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfilePostCommand {
  text: string;
  resourceId?: number | null;
  resourceType?: ProfileResourceType | null;
}
