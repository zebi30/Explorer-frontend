export interface Blog {
    id: number;
    title: string;
    description: string;  
    createdAt: string;
    images: string[];
    userId: number;
    comments?: Comment[];
    username: string;
}

export interface Comment {
    id: number;
    text: string;
    userId: number;
    authorName: string;
    createdAt: string;
    lastUpdatedAt?: string;
}
