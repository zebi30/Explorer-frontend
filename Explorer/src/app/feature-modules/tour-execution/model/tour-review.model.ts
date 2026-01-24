export interface TourReview {
    id?: number;
    userId: number;
    userName?: string;
    tourId: number;
    rating: number;
    completedPercent: number;
    comment: string;
    createdAt?: Date;
    updatedAt?: Date;
    pictureUrl: string;
    helpfulCount?: number;  // DODANO
}
