export interface Achievement {
  id: number;
  code: string;
  name: string;
  description: string;
  iconUrl?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  threshold?: number | null;
  userRole?: number[];
}
