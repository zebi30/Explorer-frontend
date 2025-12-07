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
}
