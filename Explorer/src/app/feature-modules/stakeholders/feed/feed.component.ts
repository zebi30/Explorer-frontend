import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { StakeholdersService } from '../stakeholders.service';
import { BlogService } from '../../blog/blog.service';
import { environment } from 'src/env/environment';
import { UserDto } from '../user-model';
import { ProfilePost, ProfilePostCommand, ProfileResourceType } from '../model/profile-post.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { Router } from '@angular/router';
import { PublishedToursService } from 'src/app/feature-modules/tour-authoring/published-tours/published-tours.service';

@Component({
  selector: 'xp-feed',
  templateUrl: './feed.component.html',
  styleUrls: ['./feed.component.scss']
})
export class FeedComponent implements OnInit {
  allPosts: any[] = [];
  displayedPosts: any[] = [];
  postsLoading = false;
  postsPage = 1;
  postsPageSize = 6;
  postsTotalCount = 0;
  postsTotalPages = 0;

  ProfileResourceType = ProfileResourceType;

  constructor(
    private stakeholdersService: StakeholdersService,
    private blogService: BlogService,
    private router: Router,
    private authService: AuthService,
    private publishedToursService: PublishedToursService
  ) {}

  get currentUserIsAuthor(): boolean {
    const role = (this.authService.user$.value?.role || '').toString().toLowerCase();
    return role === 'author';
  }

  navigatePreview(type: ProfileResourceType | null, resourceId: number | null | undefined, event?: MouseEvent): void {
    if (event) { event.stopPropagation(); event.preventDefault(); }
    console.debug('navigatePreview(feed) called', { type, resourceId, isAuthor: this.currentUserIsAuthor });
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
    this.loadFeed();
  }

  private loadFeed(): void {
    this.postsLoading = true;
    this.stakeholdersService.getProfile().subscribe({
      next: (profile: any) => {
        const userId = profile.userId;
        this.stakeholdersService.getFollowingUsers(userId).subscribe({
          next: (users: UserDto[]) => {
            if (!users || users.length === 0) {
              this.allPosts = [];
              this.updatePagination();
              this.postsLoading = false;
              return;
            }

            const calls = users.map(u =>
              this.stakeholdersService.getUsersProfilePosts(1, 10, u.id).pipe(
                map(res => ({ user: u, posts: res.results || [] })),
                catchError(() => of({ user: u, posts: [] }))
              )
            );

            forkJoin(calls).subscribe({
              next: (results: any[]) => {
                const aggregated: any[] = [];
                results.forEach(r => {
                  (r.posts || []).forEach((p: any) => {
                    p.user = r.user;
                    aggregated.push(p);
                  });
                });

                aggregated.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                this.allPosts = aggregated;
                this.allPosts.forEach(p => this.loadPreviewForPost(p));
                this.postsLoading = false;
                this.updatePagination();
              },
              error: (err) => {
                console.error('Failed to load feed posts', err);
                this.postsLoading = false;
              }
            });
          },
          error: (err) => { console.error('Failed to get following users', err); this.postsLoading = false; }
        });
      },
      error: (err) => { console.error('Failed to get profile', err); this.postsLoading = false; }
    });
  }

  private updatePagination(): void {
    this.postsTotalCount = this.allPosts.length;
    this.postsTotalPages = Math.max(1, Math.ceil(this.postsTotalCount / this.postsPageSize));
    this.setPostsPage(1, true);
  }

  setPostsPage(deltaOrPage: number, absolute = false): void {
    let next = absolute ? deltaOrPage : (this.postsPage + deltaOrPage);
    if (next < 1) next = 1;
    if (this.postsTotalPages && next > this.postsTotalPages) next = this.postsTotalPages;
    if (next === this.postsPage && !absolute) return;
    this.postsPage = next;
    const start = (this.postsPage - 1) * this.postsPageSize;
    this.displayedPosts = this.allPosts.slice(start, start + this.postsPageSize);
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
          let imageUrl = this.parseImagePath(imageRaw);
          if (imageUrl && imageUrl.startsWith('/')) imageUrl = environment.apiRoot + imageUrl;
          const title = tour.name || tour.title || 'Tour';
          const desc = (tour.description || '').toString();
          const snippet = this.truncate(this.stripHtml(desc), 140);
          post.preview = { type: ProfileResourceType.Tour, imageUrl, title, snippet, raw: tour };
        },
        error: () => {}
      });
    } else if (normType === ProfileResourceType.Blog) {
      this.blogService.getBlogById(id).subscribe({
        next: (blog: any) => {
          let imageUrl = '';
          if (blog.images && blog.images.length > 0) {
            imageUrl = blog.images[0];
            if (imageUrl && imageUrl.startsWith('/')) imageUrl = environment.apiRoot + imageUrl;
            else if (imageUrl && !imageUrl.startsWith('http')) imageUrl = environment.apiRoot + '/' + imageUrl;
          }
          if (!imageUrl) {
            imageUrl = blog.imagePath || blog.imageUrl || 'assets/blog2.jfif';
            if (imageUrl && imageUrl.startsWith('/')) imageUrl = environment.apiRoot + imageUrl;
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
        error: () => {}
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

  private stripHtml(html: string): string {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  private truncate(s: string, n: number): string {
    if (!s) return '';
    return s.length > n ? s.slice(0, n).trim() + '…' : s;
  }

}
