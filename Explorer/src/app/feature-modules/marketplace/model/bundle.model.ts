export enum BundleStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export interface Bundle {
  id: number;
  authorId: number;
  name: string;
  price: number;
  status: BundleStatus;
  tourIds: number[];
  createdAt: Date;
  publishedAt?: Date;
}

export interface CreateBundleDto {
  name: string;
  price: number;
  tourIds: number[];
}

export interface UpdateBundleDto {
  name: string;
  price: number;
  tourIds: number[];
}
