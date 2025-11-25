export interface AdminMapItem {
    id: string;
    numericId?: number;
    type: string; // "monument" | "facility"
    name: string;
    latitude?: number | null;
    longitude?: number | null;
}
