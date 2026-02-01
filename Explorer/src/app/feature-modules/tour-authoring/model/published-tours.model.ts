import { KeyPointDto } from './tourist-tour.dto'; 

export interface PublishedTour {
  id: number;
  name: string;
  description: string;
  difficulty: string;         
  tags: string[];
  price: number;
  authorName?: string;
  authorUsername?: string;
  publishedDate?: string;
  distance: number;           
  duration: number;           
  firstKeyPoint: KeyPointDto;
  imageUrl?: string;
  authorId: number;
}
