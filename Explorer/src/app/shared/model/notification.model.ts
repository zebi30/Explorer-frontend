export interface NotificationDto {
    id: number;
    recipientId: number;
    senderId: number;
    content: string;
    status: string;
    timestamp: Date;
    referenceId: number;
    title?: string;
    message?: string;
    createdAt?: Date;
    isRead?: boolean;
}
