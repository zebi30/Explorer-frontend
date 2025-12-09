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
