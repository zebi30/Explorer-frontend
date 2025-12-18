export interface OrderItem {
    tourId: number;
    tourName: string;
    price: number;
}

export interface ShoppingCart {
    id: number;
    touristId: number;
    items: OrderItem[];
    totalPrice: number;
}

export interface TourPurchaseToken {
    id: number;
    touristId: number;
    tourId: number;
    tourName?: string;
    purchaseDate: Date;
    isUsed: boolean;
}
