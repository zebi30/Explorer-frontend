export interface TourProblemMessageDto {
    id?: number;
    tourProblemId: number;
    senderId: number;
    content: string;
    timestamp?: Date;
}

export interface PagedResult<T> {
    results: T[];
    totalCount: number;
}
