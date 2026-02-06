import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserDto } from '../user-model';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProfilePost, ProfileResourceType } from '../model/profile-post.model';
import { BlogService } from '../../blog/blog.service';
import { environment } from 'src/env/environment';
import { resolveImageUrl } from 'src/app/shared/utils/image-utils';
import { Blog } from '../../blog/model/blog.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { UserMessagingService } from '../../user-messaging/user-messaging.service';
import { PublishedToursService } from 'src/app/feature-modules/tour-authoring/published-tours/published-tours.service';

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
  postsPageSize = 3;
  postsTotalCount = 0;
  postsTotalPages = 0;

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
    , private blogService: BlogService,
    private authService: AuthService,
    private publishedToursService: PublishedToursService
  ) {}

  get currentUserIsAuthor(): boolean {
    const role = (this.authService.user$.value?.role || '').toString().toLowerCase();
    return role === 'author';
  }

  navigatePreview(type: ProfileResourceType | null, resourceId: number | null | undefined, event?: MouseEvent): void {
    if (event) { event.stopPropagation(); event.preventDefault(); }
    console.debug('navigatePreview(user-profile) called', { type, resourceId, isAuthor: this.currentUserIsAuthor });
    if (type === null || type === undefined || resourceId == null) return;
    const rid = Number(resourceId);
    if (isNaN(rid) || rid <= 0) { console.warn('invalid resourceId', resourceId); return; }
    if (type === ProfileResourceType.Blog) {
      this.router.navigate(['/blog', rid]).then(ok => console.debug('navigated to blog', ok)).catch(err => console.error(err));
      return;
    }
    if (this.currentUserIsAuthor) {
      this.router.navigate(['/author-tours', rid]).then(ok => console.debug('navigated to author-tours', ok)).catch(err => console.error(err));
      return;
    }
    this.publishedToursService.getPublishedTours().subscribe({
      next: (tours: any[]) => {
        const found = (tours || []).some(t => (t && Number(t.id)) === rid);
        console.debug('published tours check', { rid, found });
        const target = found ? ['/published-tours', rid] : ['/tour-start', rid];
        this.router.navigate(target).then(ok => console.debug('navigated to', target, ok)).catch(err => console.error('navigate error', err));
      },
      error: (err) => {
        console.error('failed to fetch published tours', err);
        this.router.navigate(['/tour-start', rid]).then(ok => console.debug('navigated to tour-start on error', ok)).catch(e => console.error(e));
      }
    });
  }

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
      next: (res: PagedResults<ProfilePost>) => {
        this.posts = res.results || [];
        this.postsTotalCount = (res as any).totalCount || 0;
        this.postsTotalPages = Math.max(1, Math.ceil(this.postsTotalCount / this.postsPageSize));
        this.posts.forEach(p => {
          if (p.resourceType !== null && p.resourceType !== undefined && p.resourceId) {
            this.loadPreviewForPost(p);
          }
        });
      },
      error: (err: any) => {
        console.error('Failed to load user posts', err);
        this.snackBar.open('Failed to load posts.', 'Close', { duration: 3000 });
      },
      complete: () => this.postsLoading = false
    });
  }

  setPostsPage(deltaOrPage: number, absolute = false): void {
    let next = absolute ? deltaOrPage : (this.postsPage + deltaOrPage);
    if (next < 1) next = 1;
    if (this.postsTotalPages && next > this.postsTotalPages) next = this.postsTotalPages;
    if (next === this.postsPage) return;
    this.postsPage = next;
    this.loadPosts();
  }

  get postsPageNumbers(): number[] {
    const pages: number[] = [];
    const total = this.postsTotalPages || 1;
    const cur = this.postsPage || 1;
    if (total <= 3) {
      for (let i = 1; i <= total; i++) pages.push(i);
      return pages;
    }
    if (cur === 1) pages.push(1, 2, 3);
    else if (cur === total) pages.push(total - 2, total - 1, total);
    else pages.push(cur - 1, cur, cur + 1);
    return pages;
  }

  private loadPreviewForPost(post: any): void {
    const type = post.resourceType;
    const normType = this.normalizeResourceType(type);
    const id = post.resourceId;
    if (normType === null || id === null || id === undefined) return;
    if (normType === ProfileResourceType.Tour) {
      this.stakeholdersService.getPublicTour(id).subscribe({
        next: (tour: any) => {
          const imageRaw = (tour.firstKeyPoint && tour.firstKeyPoint.imagePath) || (tour.keyPoints && tour.keyPoints[0] && (tour.keyPoints[0].imagePath || tour.keyPoints[0].image)) || tour.imageUrl || '';
          const imageUrl = this.parseImagePath(imageRaw);
          const title = tour.name || tour.title || 'Tour';
          const desc = (tour.description || '').toString();
          const snippet = this.truncate(this.stripHtml(desc), 140);
          post.preview = { type: ProfileResourceType.Tour, imageUrl, title, snippet, raw: tour };
        },
        error: (err) => {
          console.error('Failed to load tour preview for user post', err);
        }
      });
    } else if (normType === ProfileResourceType.Blog) {
      this.blogService.getBlogById(id).subscribe({
        next: (blog: Blog) => {
          let imageUrl = '';
          if (blog.images && blog.images.length > 0) {
            imageUrl = blog.images[0];
            if (imageUrl && imageUrl.startsWith('/')) imageUrl = environment.apiRoot + imageUrl;
            else if (imageUrl && !imageUrl.startsWith('http')) imageUrl = environment.apiRoot + '/' + imageUrl;
          }
          if (!imageUrl) {
            imageUrl = 'assets/blog2.jfif';
          }
          const title = blog.title || 'Blog';
          let snippet = '';
          try {
            const parsed = JSON.parse(blog.description || '[]');
            if (Array.isArray(parsed)) {
              const firstText = parsed.find((b: any) => b.type === 'text');
              snippet = firstText ? this.stripHtml(firstText.content || '') : '';
            } else {
              snippet = this.stripHtml(blog.description || '');
            }
          } catch (e) {
            snippet = this.stripHtml(blog.description || '');
          }
          snippet = this.truncate(snippet, 140);
          post.preview = { type: ProfileResourceType.Blog, imageUrl, title, snippet, raw: blog };
        },
        error: (err) => {
          console.error('Failed to load blog preview for user post', err);
        }
      });
    }
  }

  private normalizeResourceType(type: any): ProfileResourceType | null {
    if (type === null || type === undefined) return null;
    if (typeof type === 'number') {
      return type as ProfileResourceType;
    }
    if (typeof type === 'string') {
      const s = type.toLowerCase();
      if (s === 'tour' || s.includes('tour')) return ProfileResourceType.Tour;
      if (s === 'blog' || s.includes('blog')) return ProfileResourceType.Blog;
      const n = Number(type);
      if (!isNaN(n)) return n as ProfileResourceType;
    }
    return null;
  }

  private parseImagePath(raw: any): string {
    if (!raw) return '';
    let s: any = raw;
    if (typeof s === 'object') {
      if (s.url) s = s.url;
      else s = JSON.stringify(s);
    }
    s = (s || '').toString().trim();
    s = s.replace(/\\/g, '/');
    try {
      const parsed = JSON.parse(s);
      if (parsed && parsed.url) s = parsed.url;
    } catch (_) { }
    s = s.replace(/^\{"url":"?/, '').replace(/"?}$/, '').replace(/^"|"$/g, '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const root = (environment.apiRoot || '').replace(/\/$/, '');
    if (s.startsWith('/')) return root + s;
    return root + '/' + s;
  }
  getProfileImage(path?: string | null): string {
    return resolveImageUrl(path, 'assets/images/default-avatar.png');
  }

  private stripHtml(html: string): string {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  private truncate(s: string, n: number): string {
    if (!s) return '';
    return s.length > n ? s.slice(0, n).trim() + '…' : s;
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

