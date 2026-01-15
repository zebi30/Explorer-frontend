export interface SearchItem {
  id: number;
  title: string;
  type: number;
  description?: string | null;
  url?: string | null;
  photo?: string | null;
}
