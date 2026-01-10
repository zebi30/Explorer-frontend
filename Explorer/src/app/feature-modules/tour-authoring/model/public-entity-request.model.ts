export enum EntityType {
  KeyPoint = 0,
  Facility = 1
}

export enum RequestStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2
}

export interface PublicEntityRequest {
  id?: number;
  authorId: number;
  entityType: EntityType;
  entityId: number;
  status: RequestStatus;
  requestedAt: Date;
  processedAt?: Date;
  processedByAdminId?: number;
  adminComment?: string;
}

export interface CreatePublicEntityRequest {
  entityType: EntityType;
  entityId: number;
}
