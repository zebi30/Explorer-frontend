import { Component, OnInit } from '@angular/core';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProfilePost, ProfilePostCommand, ProfileResourceType } from '../model/profile-post.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'xp-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  
  profile: UserProfileDto;
  isEditing: boolean = false;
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
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.getProfile();
    this.loadPosts();
  }

  getProfile(): void {
    this.stakeholdersService.getProfile().subscribe({
      next: (profile: UserProfileDto) => {
        this.profile = profile;
        if (this.profile && this.profile.userId) {
          this.loadStats(this.profile.userId);
        }
      },
      error: (err) => {
        console.error('Failed to get profile', err);
      }
    });
  }

  openFollows(type: string): void {
    if (this.profile && this.profile.userId) {
      this.router.navigate(['/user-profile', this.profile.userId, 'follows'], { 
        queryParams: { tab: type } 
      });
    }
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