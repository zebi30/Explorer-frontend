import { BlogStatus } from "./blog-status.enum";
import { BlogQualityStatus } from "./blog-quality-status.enum";
import { BlogLocation } from "./blog-location.model";

export interface Blog {
    id: number;
    title: string;
    description: string;  
    createdAt: string;
    images: string[];
    userId: number;
    status: BlogStatus;
    lastModifiedAt?: string;
    comments?: Comment[];
    username: string;
    qualityStatus: BlogQualityStatus;
    authorProfilePicture : string;
    location?: BlogLocation;
}

export interface Comment {
    id: number;
    text: string;
    userId: number;
    authorName: string;
    createdAt: string;
    lastUpdatedAt?: string;
}
