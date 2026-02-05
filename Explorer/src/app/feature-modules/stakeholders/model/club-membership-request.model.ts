export interface ClubMembershipRequest {
    id: number;
    clubId: number;
    touristId: number;
    touristUsername?: string;
    requestedAt: Date;
    status: MembershipRequestStatus;
}

export enum MembershipRequestStatus {
    Processing = 0,
    Accepted = 1,
    Rejected = 2
}