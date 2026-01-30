export interface ClubMember {
    id: number;
    userId: number;
    clubId: number;
    joinedAt?: Date;
    // User details
    username?: string;
    name?: string;
    surname?: string;
    email?: string;
}

export interface InviteMemberRequest {
    userId: number;
}

export interface ChangeStatusRequest {
    status: 'Active' | 'Closed';
}
