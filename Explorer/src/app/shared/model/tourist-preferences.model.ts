export interface TransportRatings {
  walk: number;
  bike: number;
  car: number;
  boat: number;
}

export interface TouristPreferencesDto {
  id?: number;
  difficulty?: number | null;
  transportRatings?: TransportRatings;
  tags?: string[];
}

export type UpsertTouristPreferencesDto = TouristPreferencesDto;
