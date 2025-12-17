export interface BlogVoteDto {
  userId: number;
  votedAt: string;
  type: VoteTypeDto;
}

export interface VoteResponse {
  upvotes: number;
  downvotes: number;
  userVote: BlogVoteDto | null;
}

export enum VoteTypeDto {
  Upvote = 1,
  Downvote = -1
}
