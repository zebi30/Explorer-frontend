export interface Club {
    id?: number; 
    name: string;
    description: string;
    imageUris: string[];
    ownerId: number;
    isActive?: boolean;
    status?: 'Active' | 'Closed';
}