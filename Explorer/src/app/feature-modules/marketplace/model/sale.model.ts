export interface Sale {
  id: number;
  authorId: number;
  discountPercent: number;
  startDate: Date;
  endDate: Date;
  tourIds: number[];
}

export interface CreateSaleDto {
  tourIds: number[];
  startDate: Date;
  endDate: Date;
  discountPercent: number;
}

export interface TourWithSaleInfo {
  tourId: number;
  originalPrice: number;
  discountPercent: number;
  discountedPrice: number;
  isOnSale: boolean;
}
