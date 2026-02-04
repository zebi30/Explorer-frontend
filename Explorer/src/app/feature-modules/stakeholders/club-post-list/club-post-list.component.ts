import { Component, Input, OnInit } from '@angular/core';
import { ClubPost, ResourceType } from '../model/club-post.model';
import { StakeholdersService } from '../stakeholders.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { Club } from '../model/club.model';
import { Router } from '@angular/router'; // 1. DODAJ OVAJ IMPORT

@Component({
  selector: 'xp-club-post-list',
  templateUrl: './club-post-list.component.html',
  styleUrls: ['./club-post-list.component.css']
})
export class ClubPostListComponent implements OnInit {
  @Input() clubId: number;
  clubPosts: ClubPost[] = [];
  user: User;
  selectedPost: ClubPost | null = null;
  shouldRenderClubPostForm: boolean = false;
  shouldEdit: boolean = false;
  club: Club | undefined;
  ResourceTypeEnum = ResourceType;

  constructor(
    private stakeholdersService: StakeholdersService,
    private authService: AuthService,
    private router: Router // 2. DODAJ ROUTER OVDE
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
    this.getClubPosts();
    this.getClub(this.clubId);
  }

  getClubPosts(): void {
    this.stakeholdersService.getClubPosts(this.clubId).subscribe({
      next: (posts: ClubPost[]) => {
        this.clubPosts = posts;
      },
      error: (err) => {
        console.error('Error fetching club posts:', err);
      }
    });
  }

  getClub(clubId: number): void {
    this.stakeholdersService.getClub(clubId).subscribe({
      next: (club: Club) => {
        this.club = club;
      },
      error: (err) => {
        console.error('Error fetching club details:', err);
      }
    });
  }

  onAddClicked(): void {
    this.selectedPost = null;
    this.shouldEdit = false;
    this.shouldRenderClubPostForm = true;
  }

  onEditClicked(post: ClubPost): void {
    this.selectedPost = post;
    this.shouldEdit = true;
    this.shouldRenderClubPostForm = true;
  }

  onDeleteClicked(postId: number): void {
    if (confirm('Are you sure you want to delete this post?')) {
      this.stakeholdersService.deleteClubPost(this.clubId, postId).subscribe({
        next: () => {
          this.getClubPosts();
        },
        error: (err) => {
          console.error('Error deleting club post:', err);
        }
      });
    }
  }

  onPostUpdated(): void {
    this.getClubPosts();
    this.shouldRenderClubPostForm = false;
    this.selectedPost = null;
  }

  isAuthor(authorId: number): boolean {
    return this.user?.id === authorId;
  }

  isClubOwner(): boolean {
    return this.club?.ownerId === this.user?.id;
  }

  navigateToResource(post: any): void {
    const path = post.resourceType === 0 ? '/published-tours' : '/blog';
    this.router.navigate([path, post.resourceId]);
  }
}