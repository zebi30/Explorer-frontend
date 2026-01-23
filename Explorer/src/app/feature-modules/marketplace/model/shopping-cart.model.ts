export interface OrderItem {
    tourId: number;
    tourName: string;
    price: number;
    originalPrice?: number;
    discountedPrice?: number;
    discountPercent?: number;
    isOnSale?: boolean;
    saleStartDate?: string;
    saleEndDate?: string;
}

export interface ShoppingCart {
    id: number;
    touristId: number;
    items: OrderItem[];
    bundleItems?: BundleOrderItem[];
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

export interface BundleOrderItem {
    bundleId: number;
    bundleName: string;
    price: number;
}
