export interface TourSearchByDistanceRequest {
  latitude: number;
  longitude: number;
  distance: number;
}

export interface TourSummary {
  id: number;
  name: string;
  description?: string;
  difficulty?: number | string;
  tags?: string[];
  keyPointName?: string;
  keyPointLatitude?: number;
  keyPointLongitude?: number;
}
