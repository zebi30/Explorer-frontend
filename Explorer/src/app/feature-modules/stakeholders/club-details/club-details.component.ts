import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Club } from '../model/club.model';
import { ClubMembershipRequest } from '../model/club-membership-request.model';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { environment } from 'src/env/environment';

@Component({
  selector: 'xp-club-details',
  templateUrl: './club-details.component.html',
  styleUrls: ['./club-details.component.css']
})
export class ClubDetailsComponent implements OnInit {
  club: Club | undefined;
  clubId: number;
  currentUser: User;
  isMember: boolean = false;
  isOwner: boolean = false;
  pendingRequest: ClubMembershipRequest | null = null;

  constructor(
    private route: ActivatedRoute,
    private stakeholdersService: StakeholdersService,
    private authService: AuthService 
  ) { }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.clubId = Number(params.get('id'));
      this.getClubDetails(this.clubId);
    });

    this.authService.user$.subscribe(user => {
      this.currentUser = user;
      if (this.club) {
        this.checkUserStatus();
      }
    });
  }

  getClubDetails(clubId: number): void {
    this.stakeholdersService.getClub(clubId).subscribe({
      next: (club: Club) => {
        this.club = club;
        this.checkUserStatus(); 
      },
      error: (err) => {
        console.error('Error fetching club details:', err);
      }
    });
  }

  checkUserStatus(): void {
  if (!this.club || !this.currentUser || !this.currentUser.id || this.currentUser.id === 0) {
    console.log('Missing data for check:', { club: !!this.club, user: !!this.currentUser });
    return;
  }

  const currentUserId = Number(this.currentUser.id);
  const ownerId = Number(this.club.ownerId);

  console.log('Current logged in User ID:', currentUserId);
  console.log('Club Owner ID:', ownerId);

  this.isOwner = ownerId === currentUserId;
  if (this.isOwner) {
    this.isMember = true;
    return;
  }

  this.stakeholdersService.getClubMembers(this.clubId).subscribe({
    next: (members: any[]) => {
      console.log('Members received from server:', members);
 
      this.isMember = members.some(m => Number(m.userId) === currentUserId);
      
      console.log('Result - Am I a member?', this.isMember);

      if (!this.isMember) {
        this.fetchPendingRequest(currentUserId);
      } else {
        this.pendingRequest = null;
      }
    },
    error: (err) => {
      console.error('Error fetching members list:', err);
      this.fetchPendingRequest(currentUserId);
    }
  });
  }

  onJoinClub(): void {
    this.stakeholdersService.sendMembershipRequest(this.clubId).subscribe({
        next: (req) => {
            this.pendingRequest = req;
            alert('Your request to join has been sent to the owner.');
        },
        error: (err) => {
            console.error(err);
            alert(err.error || 'Failed to send request.');
        }
    });
  }

  onWithdrawRequest(): void {
    if (this.pendingRequest) {
        this.stakeholdersService.withdrawMembershipRequest(this.pendingRequest.id).subscribe({
            next: () => {
                this.pendingRequest = null;
                alert('Request withdrawn successfully.');
            },
            error: (err) => alert('Failed to withdraw request.')
        });
    }
  }

  openImage(path: string | undefined | null): void {
     if (!path) return;

  let fullUrl = '';

  if (path.startsWith('http')) {
    fullUrl = path;
  } else {
    const baseUrl = environment.apiHost.replace(/\/api\/?$/, '/');
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    fullUrl = `${baseUrl}${cleanPath}`;
  }

  window.open(fullUrl, '_blank');
  }
  fetchPendingRequest(currentUserId: number): void {
    this.stakeholdersService.getPendingRequests(this.clubId).subscribe({
    next: (requests: any) => {
      const requestsArray = requests ? (Array.isArray(requests) ? requests : (requests.results || [])) : [];
      
      this.pendingRequest = requestsArray.find((r: any) => 
        Number(r.touristId) === currentUserId
      ) || null;

      console.log('My pending request status:', this.pendingRequest);
    },
    error: (err) => {
      console.error('Failed to fetch pending requests', err);
      this.pendingRequest = null;
    }
  });
}
}