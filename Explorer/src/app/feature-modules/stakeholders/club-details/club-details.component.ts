import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Club } from '../model/club.model';
import { ClubMember } from '../model/club-member.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'xp-club-details',
  templateUrl: './club-details.component.html',
  styleUrls: ['./club-details.component.css']
})
export class ClubDetailsComponent implements OnInit {
  club: Club | undefined;
  clubId: number;
  members: ClubMember[] = [];
  currentUserId: number = 0;
  isOwner: boolean = false;
  
  // For inviting members
  inviteUserId: number | null = null;
  showInviteForm: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private stakeholdersService: StakeholdersService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.currentUserId = user.id;
      this.checkIfOwner();
    });

    this.route.paramMap.subscribe(params => {
      this.clubId = Number(params.get('id'));
      this.getClubDetails(this.clubId);
    });
  }

  getClubDetails(clubId: number): void {
    this.stakeholdersService.getClub(clubId).subscribe({
      next: (club: Club) => {
        this.club = club;
        this.checkIfOwner();
        if (this.isOwner) {
          this.loadMembers();
        }
      },
      error: (err) => {
        console.error('Error fetching club details:', err);
      }
    });
  }

  checkIfOwner(): void {
    if (this.club && this.currentUserId) {
      this.isOwner = this.club.ownerId === this.currentUserId;
    }
  }

  loadMembers(): void {
    if (!this.clubId) return;
    
    this.stakeholdersService.getClubMembers(this.clubId).subscribe({
      next: (members: ClubMember[]) => {
        this.members = members;
      },
      error: (err) => {
        console.error('Error loading members:', err);
      }
    });
  }

  toggleClubStatus(): void {
    if (!this.club || !this.clubId) return;

    const newStatus: 'Active' | 'Closed' = this.club.status === 'Active' ? 'Closed' : 'Active';
    
    this.stakeholdersService.changeClubStatus(this.clubId, newStatus).subscribe({
      next: (updatedClub: Club) => {
        this.club = updatedClub;
        alert(`Club status changed to ${newStatus}`);
      },
      error: (err) => {
        console.error('Error changing club status:', err);
        alert('Failed to change club status');
      }
    });
  }

  toggleInviteForm(): void {
    this.showInviteForm = !this.showInviteForm;
    if (!this.showInviteForm) {
      this.inviteUserId = null;
    }
  }

  inviteMember(): void {
    if (!this.clubId || !this.inviteUserId) {
      alert('Please enter a valid user ID');
      return;
    }

    if (this.club?.status !== 'Active') {
      alert('Cannot invite members - club is not active');
      return;
    }

    this.stakeholdersService.inviteMember(this.clubId, this.inviteUserId).subscribe({
      next: (member: ClubMember) => {
        this.members.push(member);
        this.inviteUserId = null;
        this.showInviteForm = false;
        alert('Member invited successfully');
      },
      error: (err) => {
        console.error('Error inviting member:', err);
        alert('Failed to invite member: ' + (err.error?.message || 'Unknown error'));
      }
    });
  }

  removeMember(memberId: number): void {
    if (!this.clubId) return;

    if (this.club?.status !== 'Active') {
      alert('Cannot remove members - club is not active');
      return;
    }

    if (!confirm('Are you sure you want to remove this member?')) {
      return;
    }

    this.stakeholdersService.removeMember(this.clubId, memberId).subscribe({
      next: () => {
        this.members = this.members.filter(m => m.id !== memberId);
        alert('Member removed successfully');
      },
      error: (err) => {
        console.error('Error removing member:', err);
        alert('Failed to remove member');
      }
    });
  }

  openImage(url: string): void {
    window.open(url, '_blank');
  }

}
