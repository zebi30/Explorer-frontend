export interface Coupon {
  id: number;
  code: string;
  discountPercent: number;
  validUntil?: Date;
  tourId?: number;
  bundleId?: number;
  isActive?: boolean;
  authorId: number;
  createdAt: Date;
}

export interface CreateCouponDto {
  discountPercent: number;
  tourId?: number;
  bundleId?: number;
  validUntil?: Date;
}

export interface AppliedCoupon {
  code: string;
  discountPercent: number;
  discountedItems?: number[]; // tourIds or bundleId
}
