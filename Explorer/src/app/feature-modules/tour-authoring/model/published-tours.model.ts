import { KeyPointDto } from './tourist-tour.dto'; 

export interface PublishedTour {
  id: number;
  name: string;
  description: string;
  difficulty: string;         
  tags: string[];
  price: number;
  originalPrice?: number;
  discountedPrice?: number;
  discountPercent?: number;
  isOnSale?: boolean;
  saleStartDate?: string;
  saleEndDate?: string;
  authorName?: string;
  authorUsername?: string;
  publishedDate?: string;
  distance: number;           
  duration: number;           
  firstKeyPoint: KeyPointDto;
  imageUrl?: string;
  authorId: number;
}
