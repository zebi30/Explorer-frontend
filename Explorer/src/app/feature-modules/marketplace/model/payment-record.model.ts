export interface PaymentRecord {
  id: number;
  touristId: number;
  tourId?: number;
  bundleId?: number;
  price: number;
  paymentDate: Date;
}
