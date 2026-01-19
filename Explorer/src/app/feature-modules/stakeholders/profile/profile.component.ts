import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd, ActivationEnd } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/infrastructure/auth/auth.service'; 
import { SocialEncounterService } from '../../encounters/social-encounter/social-encounter.service';
import { TouristXpProfileDto } from '../../encounters/social-encounter/social-encounter.model';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { ProfilePost, ProfilePostCommand, ProfileResourceType } from '../model/profile-post.model';

@Component({
  selector: 'xp-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  
  profile: UserProfileDto;
  profileLoading = false;
  profileError = false;
  isEditing: boolean = false;
  xpProfile?: TouristXpProfileDto; 
  isTourist = false;
  private destroy$ = new Subject<void>();
  followersCount: number = 0;
  followingCount: number = 0;
  posts: ProfilePost[] = [];
  postsLoading = false;
  postsPage = 1;
  postsPageSize = 10;
  newPost: ProfilePostCommand = { text: '', resourceId: null, resourceType: null };
  showComposer = false;
  editingPostId: number | null = null;
  editingPost: ProfilePostCommand | null = null;
  resourceTypes = [
    { label: 'Tour', value: ProfileResourceType.Tour },
    { label: 'Blog', value: ProfileResourceType.Blog }
  ];
  ProfileResourceType = ProfileResourceType;

  constructor(
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar,
    private socialEncounterService: SocialEncounterService, 
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.getProfile();
    
    this.authService.user$.subscribe(user => {
      if (user?.role === 'tourist') {
        this.isTourist = true;
        this.loadXpProfile();
      }
    });
    
    // Reload XP profile when component becomes active (user navigates to profile)
    this.router.events
      .pipe(
        filter(event => event instanceof ActivationEnd && event.snapshot.component === ProfileComponent),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        console.log('Profile component activated - refreshing XP');
        if (this.isTourist) {
          this.loadXpProfile();
        }
      });
  }
  
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadXpProfile(): void {
    this.socialEncounterService.getProfile().subscribe({
      next: (xpProfile) => {
        this.xpProfile = xpProfile;
        console.log('XP Profile loaded:', xpProfile);
      },
      error: (err) => {
        console.error('Failed to load XP profile', err);
      }
    });
  }

  formatDate(timestamp: string): string {
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    this.loadPosts();
  }

  getProfile(): void {
    this.profileLoading = true;
    this.profileError = false;
    this.stakeholdersService.getProfile().subscribe({
      next: (profile: UserProfileDto) => {
        this.profile = profile;
        this.loadStats(this.profile.userId);
        this.profileLoading = false;
      },
      error: (err) => {
        console.error('Failed to get profile', err);
        this.profileLoading = false;
        this.profileError = true;
      }
    });
  }

  onEdit(): void {
    this.isEditing = true;
  }

  onCancel(): void {
    this.isEditing = false;
    this.getProfile();
  }

  onSave(): void {
    this.stakeholdersService.updateProfile(this.profile).subscribe({
      next: (updatedProfile) => {
        this.profile = updatedProfile;
        this.isEditing = false;
        this.snackBar.open('Profile updated successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to update profile', err);
        this.snackBar.open('Failed to update profile.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    this.stakeholdersService.uploadImage(file).subscribe({
      next: (response) => {
        this.profile.profilePicture = response.url;
        this.snackBar.open('Image uploaded successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to upload image', err);
        this.snackBar.open('Failed to upload image.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  onCreateChallenge(): void {
    if (!this.xpProfile?.canCreateEncounters) {
      this.snackBar.open('You need to reach level 10 to create challenges!', 'Close', {
        duration: 3000,
      });
      return;
    }
    
    // Navigate to challenge creation
    this.router.navigate(['/tourist/create-challenge']);
  }

  loadStats(userId: number): void {
    this.stakeholdersService.getFollowersCount(userId).subscribe(count => {
      this.followersCount = count;
    });

    this.stakeholdersService.getFollowingCount(userId).subscribe(count => {
      this.followingCount = count;
    });
  }

  loadPosts(): void {
    this.postsLoading = true;
    this.stakeholdersService.getProfilePosts(this.postsPage, this.postsPageSize).subscribe({
      next: (res) => {
        this.posts = res.results;
      },
      error: (err) => {
        console.error('Failed to load posts', err);
        this.snackBar.open('Failed to load posts.', 'Close', { duration: 3000 });
      },
      complete: () => this.postsLoading = false
    });
  }

  createPost(): void {
    const payload = this.normalizePayload({ ...this.newPost, text: (this.newPost.text || '').trim() });
    if (!this.validatePayload(payload)) {
      this.snackBar.open('Post text is required (<= 280 chars). If resource selected, provide valid ID.', 'Close', { duration: 3000 });
      return;
    }

    this.stakeholdersService.createProfilePost(payload).subscribe({
      next: () => {
        this.snackBar.open('Post created.', 'Close', { duration: 2000 });
        this.newPost = { text: '', resourceId: null, resourceType: null };
        this.showComposer = false;
        this.loadPosts();
      },
      error: (err) => {
        console.error('Failed to create post', err);
        this.snackBar.open('Failed to create post.', 'Close', { duration: 3000 });
      }
    });
  }

  startEdit(post: ProfilePost): void {
    this.editingPostId = post.id;
    this.editingPost = {
      text: post.text,
      resourceId: post.resourceId ?? null,
      resourceType: post.resourceType ?? null
    };
  }

  cancelEdit(): void {
    this.editingPostId = null;
    this.editingPost = null;
  }

  saveEdit(): void {
    if (this.editingPostId === null || !this.editingPost) {
      return;
    }
    const payload = this.normalizePayload({ ...this.editingPost, text: (this.editingPost.text || '').trim() });
    if (!this.validatePayload(payload)) {
      this.snackBar.open('Post text is required (<= 280 chars). If resource selected, provide valid ID.', 'Close', { duration: 3000 });
      return;
    }

    this.stakeholdersService.updateProfilePost(this.editingPostId, payload).subscribe({
      next: () => {
        this.snackBar.open('Post updated.', 'Close', { duration: 2000 });
        this.cancelEdit();
        this.loadPosts();
      },
      error: (err) => {
        console.error('Failed to update post', err);
        this.snackBar.open('Failed to update post.', 'Close', { duration: 3000 });
      }
    });
  }

  deletePost(id: number): void {
    this.stakeholdersService.deleteProfilePost(id).subscribe({
      next: () => {
        this.snackBar.open('Post deleted.', 'Close', { duration: 2000 });
        this.loadPosts();
      },
      error: (err) => {
        console.error('Failed to delete post', err);
        this.snackBar.open('Failed to delete post.', 'Close', { duration: 3000 });
      }
    });
  }

  private validatePayload(payload: ProfilePostCommand): boolean {
    const text = payload.text?.trim() || '';
    if (!text || text.length > 280) return false;
    if (payload.resourceType !== null && payload.resourceType !== undefined) {
      return !!payload.resourceId && payload.resourceId > 0;
    }
    return true;
  }

  private normalizePayload(payload: ProfilePostCommand): ProfilePostCommand {
    const resourceType = payload.resourceType;
    return {
      text: payload.text,
      resourceType,
      resourceId: resourceType === null || resourceType === undefined ? null : payload.resourceId
    };
  }

  toggleComposer(): void {
    this.showComposer = !this.showComposer;
    if (!this.showComposer) {
      this.newPost = { text: '', resourceId: null, resourceType: null };
    }
  }
}
