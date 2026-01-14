export interface PagedResult<T> {
  items: T[];
  total: number;
}

export enum ReportTypeDto
{
    SPAM = 0,
    HATESPEECH = 1,
    HARASSMENT = 2,
    VIOLENCE = 3,
    MISINFORMATION = 4,
    OTHER = 5
}

export enum AdminReportStatusDto {
  OPEN = 0,
  APPROVED = 1,
  DISMISSED = 2,
}

export interface CommentReportDto {
  id: number;
  blogId: number;
  commentId: number;
  userId: number;          
  reason: ReportTypeDto;          
  additionalInfo?: string;
  reportStatus: AdminReportStatusDto;
  createdAt: string;

  reviewedAt?: string;
  reviewerId?: number;
  adminNote?: string;

  commentAuthorId: number;
  commentAuthorName: string;
  commentText: string;
  commentCreatedAt: string;
}

export interface CommentReportReviewDto {
  note?: string;
}