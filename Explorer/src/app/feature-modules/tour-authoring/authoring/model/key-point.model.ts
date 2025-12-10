export interface KeyPoint {
    id?: number;
    tourId?: number;
    name: string;
    description: string;
    imagePath: string;
    secret: string;
    latitude: number;
    longitude: number;
}