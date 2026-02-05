import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Club } from '../model/club.model';
import { ClubMember } from '../model/club-member.model';
import { UserDto } from '../user-model';
import { forkJoin, of, Observable } from 'rxjs';
import { debounceTime, switchMap, startWith, map } from 'rxjs/operators';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { NotificationService } from 'src/app/shared/notification.service'; 
import { ClubMembershipRequest } from '../model/club-membership-request.model';

@Component({
  selector: 'xp-club-form',
  templateUrl: './club-form.component.html',
  styleUrls: ['./club-form.component.css']
})
export class ClubFormComponent implements OnInit {

  clubId: number | null = null;
  shouldEdit: boolean = false;
  currentUserId: number = 0;
  
  selectedFiles: File[] = []; 
  previewUrls: string[] = []; 
  allImageUris: string[] = []; 
  
  existingClub: Club | undefined;
  
  // Member management
  members: ClubMember[] = [];
  isOwner: boolean = false;
  showInviteForm: boolean = false;
  pendingRequests: ClubMembershipRequest[] = [];
  
  // Autocomplete for user search
  userSearchControl = new FormControl('');
  filteredUsers: Observable<UserDto[]>;
  selectedUser: UserDto | null = null;

  clubForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    isActive: new FormControl(true)
  });

  constructor(
    private service: StakeholdersService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.currentUserId = user.id;
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.clubId = Number(idParam);
      this.shouldEdit = true;
      this.loadClubDetails();
    }

    // Setup autocomplete
    this.filteredUsers = this.userSearchControl.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      switchMap(value => {
        if (!value || typeof value === 'string') {
          const searchTerm = value || '';
          if (searchTerm.length < 2) {
            return of([]);
          }
          return this.service.searchUsers(searchTerm);
        }
        return of([]);
      })
    );
  }

  loadClubDetails(): void {
    if (this.clubId) {
      this.service.getClub(this.clubId).subscribe({
        next: (result: Club) => {
          this.existingClub = result;
          this.allImageUris = [...result.imageUris]; 
          const isActive = result.status === 'Active' || (result as any).isActive === true;
          this.clubForm.patchValue({
            name: result.name,
            description: result.description,
            isActive: isActive
          });
          this.checkIfOwner();
          if (this.isOwner) {
            this.loadMembers();
            this.loadPendingRequests();
          }
        }
      });
    }
  }

  checkIfOwner(): void {
    if (this.existingClub && this.currentUserId) {
      this.isOwner = this.existingClub.ownerId === this.currentUserId;
    }
  }

  loadMembers(): void {
    if (!this.clubId) return;
    
    this.service.getClubMembers(this.clubId).subscribe({
      next: (members: ClubMember[]) => {
        // Fetch user details for each member
        members.forEach(member => {
          if (member.userId && !member.username) {
            this.service.getUser(member.userId).subscribe({
              next: (user) => {
                member.username = user.username;
                member.name = user.name;
                member.surname = user.surname;
                member.email = user.email;
              },
              error: (err) => console.error('Error loading user details:', err)
            });
          }
        });
        this.members = members;
      },
      error: (err) => {
        console.error('Error loading members:', err);
      }
    });
  }

  toggleClubStatus(): void {
    if (!this.existingClub || !this.clubId) return;

    const newStatus: 'Active' | 'Closed' = this.existingClub.status === 'Active' ? 'Closed' : 'Active';
    
    this.service.changeClubStatus(this.clubId, newStatus).subscribe({
      next: (updatedClub: Club) => {
        this.existingClub = updatedClub;
        const isActive = updatedClub.status === 'Active';
        this.clubForm.patchValue({ isActive });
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
      this.selectedUser = null;
      this.userSearchControl.setValue('');
    }
  }

  displayUser(user: UserDto): string {
    return user ? user.username : '';
  }

  onUserSelected(user: UserDto): void {
    this.selectedUser = user;
  }

  inviteMember(): void {
    if (!this.clubId || !this.selectedUser) {
      alert('Please select a user to invite');
      return;
    }

    if (this.existingClub?.status !== 'Active') {
      alert('Cannot invite members - club is not active');
      return;
    }

    this.service.inviteMember(this.clubId, this.selectedUser.username).subscribe({
      next: (member: ClubMember) => {
        // Populate member with user details from selected user
        member.username = this.selectedUser!.username;
        member.name = this.selectedUser!.name;
        member.surname = this.selectedUser!.surname;
        member.email = this.selectedUser!.email;
        
        this.members.push(member);
        this.selectedUser = null;
        this.userSearchControl.setValue('');
        this.showInviteForm = false;
        // Trigger notification refresh so the invited user sees the notification
        this.notificationService.triggerRefresh();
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

    if (this.existingClub?.status !== 'Active') {
      alert('Cannot remove members - club is not active');
      return;
    }

    if (!confirm('Are you sure you want to remove this member?')) {
      return;
    }

    this.service.removeMember(this.clubId, memberId).subscribe({
      next: () => {
        this.members = this.members.filter(m => m.id !== memberId);
        // Trigger notification refresh so the removed user sees the notification
        this.notificationService.triggerRefresh();
        alert('Member removed successfully');
      },
      error: (err) => {
        console.error('Error removing member:', err);
        alert('Failed to remove member');
      }
    });
  }

  onFilesSelected(event: any): void {
    const files = Array.from(event.target.files) as File[];
    files.forEach(file => {
      this.selectedFiles.push(file);
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewUrls.push(e.target.result);
      };
      reader.readAsDataURL(file);
    });
  }

  removeExistingImage(index: number): void {
    this.allImageUris.splice(index, 1);
  }

  removeNewImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.previewUrls.splice(index, 1);
  }

  submit(): void {
    if (this.clubForm.invalid) return;

    if (!this.shouldEdit && (!this.currentUserId || this.currentUserId === 0)) {
      alert('Unable to create club: User not logged in. Please refresh the page and try again.');
      return;
    }

    if (this.selectedFiles.length > 0) {
      const uploadCalls = this.selectedFiles.map(file => this.service.uploadImage(file));

      forkJoin(uploadCalls).subscribe({
        next: (responses) => {
          console.log('Upload responses:', responses);
          const newUrls = responses
            .filter(res => res && res.url)
            .map(res => res.url);
          this.saveClub([...this.allImageUris, ...newUrls]);
        },
        error: (err) => {
          console.error('Image upload error:', err);
          if (confirm('Image upload failed. Do you want to save the club without the new images?')) {
            this.saveClub(this.allImageUris);
          }
        }
      });
    } else {
      this.saveClub(this.allImageUris);
    }
  }

  private saveClub(imageUris: string[]): void {
    const club: any = {
      name: this.clubForm.value.name || "",
      description: this.clubForm.value.description || "",
      imageUris: imageUris || [],
      ownerId: this.shouldEdit && this.existingClub ? this.existingClub.ownerId : this.currentUserId,
      isActive: this.clubForm.value.isActive,
      status: this.clubForm.value.isActive ? 'Active' : 'Closed'
    };

    if (this.shouldEdit && this.clubId) {
      club.id = this.clubId;
    }

    const request = this.shouldEdit ? this.service.updateClub(club) : this.service.addClub(club);
    request.subscribe({
      next: () => this.router.navigate(['/clubs']),
      error: (err) => {
        console.error('Error saving club:', err);
        const errorMessage = err?.error?.message || err?.error || err?.message || 'Error saving club.';
        alert(errorMessage);
      }
    });
  }
  loadPendingRequests(): void {
    if (!this.clubId) return;
    this.service.getPendingRequests(this.clubId).subscribe({
      next: (requests: ClubMembershipRequest[]) => {
        this.pendingRequests = requests;
      },
      error: (err) => console.error('Error loading pending requests:', err)
    });
  }
  acceptRequest(requestId: number): void {
    this.service.acceptMembershipRequest(requestId).subscribe({
      next: () => {
        alert('Request accepted successfully!');
        this.loadPendingRequests(); 
        this.loadMembers(); 
        this.notificationService.triggerRefresh();
      },
      error: (err) => alert('Failed to accept request.')
    });
  }

  rejectRequest(requestId: number): void {
    if (!confirm('Are you sure you want to reject this request?')) return;

    this.service.rejectMembershipRequest(requestId).subscribe({
      next: () => {
        alert('Request rejected.');
        this.loadPendingRequests(); 
        this.notificationService.triggerRefresh();
      },
      error: (err) => alert('Failed to reject request.')
    });
  }
}