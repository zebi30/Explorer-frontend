import { BlogStatus } from "./blog-status.enum";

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
}

export interface Comment {
    id: number;
    text: string;
    userId: number;
    authorName: string;
    createdAt: string;
    lastModifiedAt?: string;
}
