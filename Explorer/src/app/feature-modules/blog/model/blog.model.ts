import { BlogStatus } from "./blog-status.enum";
import { BlogQualityStatus } from "./blog-quality-status.enum";
import { ReportReason } from "./comment-report-status.enum";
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
    visibleCommentCount?: number;
    isBookmarked: boolean;
}

export interface Comment {
    id: number;
    text: string;
    userId: number;
    authorName: string;
    authorProfilePicture: string;
    createdAt: string;
    lastUpdatedAt?: string;
    likeCount: number;
    isLikedByMe: boolean;
    isReportedByMe: boolean;
    isHidden: boolean
}

export interface CommentReportCreate {
    reason: ReportReason;
    additionalInfo?: string;
}

export interface CommentReportStatus {
    alreadyReported: boolean;
}

export enum BlogSortBy {
  CREATEDAT = 0,
  SCORE = 1,
  COMMENTCOUNT = 2
}

export enum SortDirection {
  ASC = 0,
  DESC = 1
}
