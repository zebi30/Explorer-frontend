export enum FacilityType{
    Toilet = 0, Restaurant = 1, Parking = 2, Other = 3
}
export interface Facility {
    id?: number;
    name: string;
    comment: string;
    longitude: number;
    latitude: number;
    type: FacilityType;
}