import { Equipment } from "src/app/feature-modules/administration/model/equipment.model";
import { KeyPoint } from "./key-point.model";

export enum TourDifficulty {
  Easy = 0,
  Medium = 1,
  Hard = 2
}

export enum TourStatus {
  Draft = 0,
  Confirmed = 1,
  Archived= 2
}

export interface Tour {
  id?: number;
  name: string;
  description?: string;
  difficulty: TourDifficulty;
  status: TourStatus;
  tags: string[];
  price: number;
  originalPrice?: number; // Original price if on sale
  discountPercent?: number; // Discount percentage if on sale
  saleId?: number; // ID of active sale
  isPurchased?: boolean; // Already purchased by current user
  authorId?: number;
  equipment?: Equipment[];
  distanceInKm?: number; 
  keyPoints?: KeyPoint[];
  durations?: { travelType: TravelType, minutes: number }[];
}




export enum TravelType {


  WALK = 'WALK',


  BIKE = 'BIKE',


  CAR = 'CAR'


}