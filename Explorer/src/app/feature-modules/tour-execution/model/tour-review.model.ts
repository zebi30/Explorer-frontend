export interface TourReview {
    id?: number;
    userId: number;
    tourId: number;
    rating: number;
    completedPercent: number;
    comment: string;
    createdAt?: Date;
    updatedAt?: Date;
    pictureUrl: string;
}
