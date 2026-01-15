export interface PurchasedTour {
  id: number;
  tourId: number;
  tourName: string;
  price: number;
  purchaseDate: string;
  isUsed: boolean;
}
