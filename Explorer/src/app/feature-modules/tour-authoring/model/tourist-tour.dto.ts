// Interfaces koje mapiraju backend DTO-ove
export interface KeyPointDto {
  id?: number;             // dodato da TypeScript ne kuka
  name: string;
  description: string;
  latitude?: number;
  longitude?: number;
  order?: number;
  imagePath?: string;       // opcionalno, ako budeš kasnije koristila slike
}


export interface TourDurationDto {
  travelType: number; // 0=Walking, 1=Cycling, 2=Driving
  minutes: number;
}

export interface TouristTourDto {
  id?: number;                       // dodato za selekciju ture
  name: string;
  firstKeyPoint: KeyPointDto;
  keyPoints?: KeyPointDto[];         // lista svih ključnih tačaka
  difficulty: number;                // 0=Easy,1=Moderate,2=Challenging
  price: number;
  tags: string[];
  distanceInKm: number;
  duration: TourDurationDto[];
  description: string;
  authorName?: string;               // placeholder za autora
  comments?: Comment[];              // placeholder recenzija
  averageRating?: number;            // placeholder za front
  totalReviews?: number;             // placeholder za front
}


export interface Comment {
  id: number;
  authorName: string;
  text: string;
  rating: number;        // 1-5
  helpful?: number;      // koliko puta je označeno kao korisno
}
