import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProfilePost, ProfilePostCommand, ProfileResourceType } from '../model/profile-post.model';
import { BlogService } from '../../blog/blog.service';
import { environment } from 'src/env/environment';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { Blog } from '../../blog/model/blog.model';

@Component({
  selector: 'xp-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  
  profile: UserProfileDto;
  profileLoading = false;
  profileError = false;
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
  repostPreview: { type: ProfileResourceType | null, imageUrl?: string, title?: string, snippet?: string, raw?: any } | null = null;
  
  showEditComposer = false;
  editRepostPreview: { type: ProfileResourceType | null, imageUrl?: string, title?: string, snippet?: string, raw?: any } | null = null;
  currentMenuPost: ProfilePost | null = null;

  constructor(
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar,
    private route: ActivatedRoute,
    private blogService: BlogService
  ) {}

  ngOnInit(): void {
    this.getProfile();
    this.loadPosts();
    this.route.queryParams.subscribe(params => {
      const repostTourId = params['repostTourId'];
      if (repostTourId) {
        const id = Number(repostTourId);
        if (!isNaN(id) && id > 0) {
          this.newPost.resourceId = id;
          this.newPost.resourceType = ProfileResourceType.Tour;
          if (!this.showComposer) this.toggleComposer();
          this.loadRepostPreview();
        }
      }
      const repostBlogId = params['repostBlogId'];
      if (repostBlogId) {
        const id = Number(repostBlogId);
        if (!isNaN(id) && id > 0) {
          this.newPost.resourceId = id;
          this.newPost.resourceType = ProfileResourceType.Blog;
          if (!this.showComposer) this.toggleComposer();
          this.loadRepostPreview();
        }
      }
    });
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
        
        this.posts.forEach(p => {
          if (p.resourceType !== null && p.resourceType !== undefined && p.resourceId) {
            this.loadPreviewForPost(p);
          }
        });
      },
      error: (err) => {
        console.error('Failed to load posts', err);
        this.snackBar.open('Failed to load posts.', 'Close', { duration: 3000 });
      },
      complete: () => this.postsLoading = false
    });
  }

  private loadPreviewForPost(post: any): void {
    const type = post.resourceType;
    const id = post.resourceId;
    if (type === null || type === undefined || id === null || id === undefined) return;
    if (type === ProfileResourceType.Tour) {
      this.stakeholdersService.getPublicTour(id).subscribe({
        next: (tour: any) => {
          const imageRaw = (tour.firstKeyPoint && tour.firstKeyPoint.imagePath) || (tour.keyPoints && tour.keyPoints[0] && (tour.keyPoints[0].imagePath || tour.keyPoints[0].image)) || tour.imageUrl || '';
          const imageUrl = this.parseImagePath(imageRaw);
          const title = tour.name || tour.title || 'Tour';
          const desc = (tour.description || '').toString();
          const snippet = this.truncate(this.stripHtml(desc), 140);
          post.preview = { type, imageUrl, title, snippet, raw: tour };
        },
        error: (err) => {
          console.error('Failed to load tour preview for post', err);
        }
      });
    } else if (type === ProfileResourceType.Blog) {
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
          post.preview = { type, imageUrl, title, snippet, raw: blog };
        },
        error: (err) => {
          console.error('Failed to load blog preview for post', err);
        }
      });
    }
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
    this.editRepostPreview = post.preview || null;
    this.showEditComposer = true;
  }

  onMenuOpened(post: ProfilePost): void {
    this.currentMenuPost = post;
  }

  cancelEdit(): void {
    this.editingPostId = null;
    this.editingPost = null;
    this.showEditComposer = false;
    this.editRepostPreview = null;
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
        this.showEditComposer = false;
        this.editingPostId = null;
        this.editingPost = null;
        this.editRepostPreview = null;
        this.loadPosts();
      },
      error: (err) => {
        console.error('Failed to update post', err);
        this.snackBar.open('Failed to update post.', 'Close', { duration: 3000 });
      }
    });
  }

  toggleEditComposer(): void {
    this.showEditComposer = !this.showEditComposer;
    if (!this.showEditComposer) {
      this.editingPostId = null;
      this.editingPost = null;
      this.editRepostPreview = null;
    }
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
      this.repostPreview = null;
    } else {
      if (this.newPost.resourceType !== null && this.newPost.resourceId) {
        this.loadRepostPreview();
      }
    }
  }

  private loadRepostPreview(): void {
    this.repostPreview = null;
    const type = this.newPost.resourceType;
    const id = this.newPost.resourceId;
    if (type === null || type === undefined || id === null || id === undefined) return;

    if (type === ProfileResourceType.Tour) {
      this.stakeholdersService.getPublicTour(id).subscribe({
        next: (tour: any) => {
          const imageRaw = (tour.firstKeyPoint && tour.firstKeyPoint.imagePath) || (tour.keyPoints && tour.keyPoints[0] && (tour.keyPoints[0].imagePath || tour.keyPoints[0].image)) || tour.imageUrl || '';
          const imageUrl = this.parseImagePath(imageRaw);
          const title = tour.name || tour.title || 'Tour';
          const desc = (tour.description || '').toString();
          const snippet = this.truncate(this.stripHtml(desc), 140);
          this.repostPreview = { type, imageUrl, title, snippet, raw: tour };
        },
        error: (err) => {
          console.error('Failed to load tour preview', err);
        }
      });
    } else if (type === ProfileResourceType.Blog) {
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
          this.repostPreview = { type, imageUrl, title, snippet, raw: blog };
        },
        error: (err) => {
          console.error('Failed to load blog preview', err);
        }
      });
    }
  }

  private parseImagePath(raw: any): string {
    if (!raw) return '';
    let s = raw;
    if (typeof s === 'object') {
      if (s.url) return s.url;
      s = JSON.stringify(s);
    }
    s = (s || '').toString();
    try {
      const parsed = JSON.parse(s);
      if (parsed && parsed.url) return parsed.url;
    } catch (_) {
    }
    s = s.replace(/^\{\"url\":\"?/, '').replace(/\"?\}$/, '').replace(/^"|"$/g, '').trim();
    if (s && s.startsWith('/')) return environment.apiRoot + s;
    return s;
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
