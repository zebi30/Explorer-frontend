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
  authorId?: number;
  equipment?: Equipment[];
  distanceInKm?: number; 
  keyPoints?: KeyPoint[];
  durations?: { travelType: TravelType, minutes: number }[];
  coverImage?: string;
  originalPrice?: number;
  discountedPrice?: number;
  discountPercent?: number;
  isOnSale?: boolean;
  saleStartDate?: string;
  saleEndDate?: string;
}




export enum TravelType {


  WALK = 'WALK',


  BIKE = 'BIKE',


  CAR = 'CAR'


}
