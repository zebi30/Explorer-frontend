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
  preview?: ProfilePostPreview | null;
}

export interface ProfilePostCommand {
  text: string;
  resourceId?: number | null;
  resourceType?: ProfileResourceType | null;
}

export interface ProfilePostPreview {
  type: ProfileResourceType | null;
  imageUrl?: string;
  title?: string;
  snippet?: string;
  raw?: any;
}
