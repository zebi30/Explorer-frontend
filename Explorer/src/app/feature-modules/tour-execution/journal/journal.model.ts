export interface Journal {
    id?: number;
    touristId: number;
    name: string;
    location: string;
    travelDate: Date;
    status: 'Draft' | 'Published'; 
}