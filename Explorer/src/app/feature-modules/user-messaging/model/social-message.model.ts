export interface SocialMessageDto {
    id?: number;
    reciverId: number;
    senderId: number;
    content: string;
    timestamp?: Date;
}

export interface PagedResult<T> {
    results: T[];
    totalCount: number;
}
