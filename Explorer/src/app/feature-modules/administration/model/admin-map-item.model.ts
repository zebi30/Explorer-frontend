export interface AdminMapItem {
    id: number;
    type: string; // "monument" | "facility"
    name: string;
    latitude?: number | null;
    longitude?: number | null;
}
