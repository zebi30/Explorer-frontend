export interface ReviewApp {
  id: number;
  userId: number;
  rating: number;
  comment?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

