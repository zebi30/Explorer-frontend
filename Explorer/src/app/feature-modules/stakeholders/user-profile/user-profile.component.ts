import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserDto } from '../user-model';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProfilePost, ProfileResourceType } from '../model/profile-post.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { UserMessagingService } from '../../user-messaging/user-messaging.service';

@Component({
  selector: 'xp-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css']
})
export class UserProfileComponent implements OnInit {
  userId: number | null = null;
  profile: UserProfileDto | null = null;
  isFollowing: boolean = false;
  followersCount: number = 0;
  followingCount: number = 0;

  posts: ProfilePost[] = [];
  postsLoading = false;
  postsPage = 1;
  postsPageSize = 10;

  resourceTypes = [
    { label: 'Tour', value: ProfileResourceType.Tour },
    { label: 'Blog', value: ProfileResourceType.Blog }
  ];
  ProfileResourceType = ProfileResourceType;
  userDto: UserDto | null = null;
  showAuthorRecentTours = false;
  showTouristRecentTours = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar,
    private messagingService: UserMessagingService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
        const idParam = params.get('id');
        this.userId = idParam ? Number(idParam) : null;
        if (!this.userId) return;

        this.loadProfile();
        this.loadStats();
        this.loadPosts();
        this.checkFollowing();
        this.loadUserInfo();
    });
  }

  openFollows(type: string): void {
    if (this.userId) {
      this.router.navigate(['/user-profile', this.userId, 'follows'], { 
        queryParams: { tab: type } 
      });
    }
  }

  private loadUserInfo(): void {
    if (!this.userId) return;
    this.stakeholdersService.getUser(this.userId).subscribe({
      next: (u: UserDto) => {
        this.userDto = u;
        const role = (u.role || '').toLowerCase();
        this.showTouristRecentTours = role === 'tourist';
        this.showAuthorRecentTours = role === 'author';
      },
      error: (err: any) => {
        console.error('Failed to load user info', err);
      }
    });
  }

  private loadProfile(): void {
    if (!this.userId) return;
    this.stakeholdersService.getUsersProfile(this.userId).subscribe({
      next: (p: UserProfileDto) => this.profile = p,
      error: (err: any) => {
        console.error('Failed to load user profile', err);
        this.snackBar.open('Failed to load user profile.', 'Close', { duration: 3000 });
      }
    });
  }

  private loadStats(): void {
    if (!this.userId) return;
    this.stakeholdersService.getFollowersCount(this.userId).subscribe(count => this.followersCount = count);
    this.stakeholdersService.getFollowingCount(this.userId).subscribe(count => this.followingCount = count);
  }

  private checkFollowing(): void {
    if (!this.userId) return;
    this.stakeholdersService.checkIfFollowing(this.userId).subscribe(is => this.isFollowing = is);
  }

  loadPosts(): void {
    if (!this.userId) return;
    this.postsLoading = true;
    this.stakeholdersService.getUsersProfilePosts(this.postsPage, this.postsPageSize, this.userId).subscribe({
      next: (res: PagedResults<ProfilePost>) => this.posts = res.results,
      error: (err: any) => {
        console.error('Failed to load user posts', err);
        this.snackBar.open('Failed to load posts.', 'Close', { duration: 3000 });
      },
      complete: () => this.postsLoading = false
    });
  }

  onFollow(): void {
    if (!this.userId) return;
    this.stakeholdersService.follow(this.userId).subscribe({
      next: () => {
        this.isFollowing = true;
        this.stakeholdersService.getFollowersCount(this.userId!).subscribe(count => this.followersCount = count);
      },
      error: (err: any) => {
        console.error('Failed to follow', err);
        this.snackBar.open('Failed to follow user.', 'Close', { duration: 3000 });
      }
    });
  }

  onUnfollow(): void {
    if (!this.userId) return;
    this.stakeholdersService.unfollow(this.userId).subscribe({
      next: () => {
        this.isFollowing = false;
        this.stakeholdersService.getFollowersCount(this.userId!).subscribe(count => this.followersCount = count);
      },
      error: (err: any) => {
        console.error('Failed to unfollow', err);
        this.snackBar.open('Failed to unfollow user.', 'Close', { duration: 3000 });
      }
    });
  }

  onSendMessage(): void {
    if (!this.userId || !this.isFollowing) return;

    this.stakeholdersService.getUser(this.userId).subscribe({
      next: user => {
        this.messagingService.openChat(user);
      },
      error: err => {
        console.error('Failed to load user for chat', err);
      }
    });
  }
}