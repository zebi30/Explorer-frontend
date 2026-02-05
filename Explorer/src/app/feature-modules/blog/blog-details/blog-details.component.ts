import { startWith } from 'rxjs/operators';
import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog, Comment } from '../model/blog.model';
import { ActivatedRoute } from '@angular/router';
import { environment } from 'src/env/environment'
import { Router } from '@angular/router'; 
import { AuthService } from '../../../infrastructure/auth/auth.service';
import { User } from '../../../infrastructure/auth/model/user.model';
import { VoteResponse } from '../model/vote-response.model';
import { BlogQualityStatus } from '../model/blog-quality-status.enum';
import { ReportReason } from '../model/comment-report-status.enum';
import { CommentReportCreate } from '../model/blog.model';

interface ContentBlock {
  type: 'text' | 'image';
  content: string;
}

@Component({
  selector: 'xp-blog-details',
  templateUrl: './blog-details.component.html',
  styleUrls: ['./blog-details.component.css']
})
export class BlogDetailsComponent implements OnInit {
  blog: Blog;
  selectedBlog: Blog;
  apiRoot = environment.apiRoot;
  currentUser: User | null = null;
  isEditingDescription = false;
  editedDescription = "";
  shouldEdit = false;
  shouldEditPublished = false;
  votes: VoteResponse | null = null;

  parsedBlocks: ContentBlock[] = [];
  comments: Comment[] = [];
  commentsLoaded = false;
  showComments = false;
  newCommentText = '';
  editingCommentId: number | null = null;
  editedCommentText = '';
  editingCreatedAt: string | null = null;

  reportingCommentId: number | null = null;
  reportReason: ReportReason = ReportReason.SPAM;
  reportInfo = '';

  ReportReason = ReportReason;

  constructor(private route: ActivatedRoute, private service: BlogService, private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.currentUser = user;
      this.getBlog();
    });
  }

  getBlog(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.service.getBlogById(id).subscribe({
      next: (result: Blog) => {
        this.blog = result;
        this.parseBlogDescription();
        this.loadComments(this.blog.id);
        this.editingCommentId = null;
        this.editedCommentText = '';
        this.loadVotes();
      },
      error: () => {
        console.error('Blog not found.');
      }
    });
  }

  private parseBlogDescription(): void {
    try {
      const parsed = JSON.parse(this.blog.description);
      if (Array.isArray(parsed)){
        this.parsedBlocks = parsed.map(block => {
          if (block.type === 'image' && block.content && !block.content.startsWith('http') && !block.content.startsWith('data:')) {
            return { ...block, content: this.apiRoot + block.content };
          }
          return block;
        });
      } else {
        this.parsedBlocks = [{ type: 'text', content: this.blog.description }];
      }
    } catch{
      this.parsedBlocks = [{ type: 'text', content: this.blog.description }];
    }
  }

  deleteBlog(id: number): void {
    if (this.isClosed) return;

    this.service.deleteBlog(id).subscribe({
      next: () => {
        this.router.navigate(['/blog']);
      },
      error: (err) => {
        console.error('Blog not deleted.', err);
      }
    })
  }

  archiveBlog(id: number): void {
    if (this.isClosed) return;
    if (!this.blog) return;

    if (this.blog.status !== 1) {
      console.error('Only posted blogs can be archived.');
      return;
    }
    
    this.service.archiveBlog(id).subscribe({
      next: () => {
        window.location.href = `/blog/${id}`;
      },
      error: (err) => console.error('Error archiving blog', err)
    });
  }

  onEditClicked(blog: Blog): void {
    this.selectedBlog = blog;

    if (this.isClosed) return;

    if(blog.status === 0) {
      this.shouldEdit = true;
      this.shouldEditPublished = true;
    } 
    else if(blog.status === 1) {
      this.shouldEditPublished = true;
      this.shouldEdit = false;
      this.isEditingDescription = false;
    }
  }

  onBlogUpdated(): void {
    this.shouldEdit = false;
    this.shouldEditPublished = false;
    this.isEditingDescription = false;
    this.getBlog();
  }

  saveDescription() {
    if (!this.blog) return;
    if (this.isClosed) return;

    this.service.updateBlogDescription(this.blog.id, this.editedDescription).subscribe({
      next: (updatedBlog: Blog) => {
        this.blog!.description = updatedBlog.description;
        this.parseBlogDescription();
        this.isEditingDescription = false;
      },
      error: (err: any) => {
        console.error('Error updating description', err);
      }
    });
  }

  toggleComments(): void
  {
    this.showComments = !this.showComments;

    if (this.showComments && this.blog && !this.commentsLoaded) {
      this.loadComments(this.blog.id);
    }
  }

  private loadComments(id: number): void
  {
    this.service.getComments(id).subscribe({
      next: (result) => {
        this.comments = result.map(c => {
          if (!c.authorProfilePicture || c.authorProfilePicture === "") {
            c.authorProfilePicture = "";
          } else if (!c.authorProfilePicture.startsWith('http')) {
            c.authorProfilePicture = this.apiRoot + c.authorProfilePicture;
          }
          return c;
        });
        this.commentsLoaded = true;

        if (!this.currentUser) {
          this.comments.forEach(c => {
            c.isReportedByMe = false;
          });
          return;
        }

        this.comments.forEach(c => {
          this.service.getReportStatus(id, c.id).subscribe({
            next: (status) => {
              c.isReportedByMe = status.alreadyReported;
            },
            error: () => {
              c.isReportedByMe = false;
            }
          });
        });
      },
      error: (err) => {
        console.error('Error loading comments', err);
      }
    });
  }
  
  showNewComment = false;
  
  addComment(): void 
  {
    if(!this.newCommentText.trim() || !this.blog) return;
    if (this.isClosed) return;

    const dto = { text: this.newCommentText.trim() };

    this.service.addComment(this.blog.id, dto).subscribe({
      next: () => {
        this.newCommentText = '';
        this.showNewComment = false;
        this.commentsLoaded = false;      
        this.loadComments(this.blog!.id);
      },

      error: (err: any) =>
      {
        console.error('Error adding comment', err);
      }
    });
  }

  cancelComment(): void {
    this.newCommentText = '';
    this.showNewComment = false;
  }

  canManageComment(c: Comment): boolean {
    if (!this.currentUser) return false;
    if (this.isClosed) return false;

    const isOwner = c.userId === this.currentUser.id;

    const created = new Date(c.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const fifteenMinutesMs = 15 * 60 * 1000;

    const inWindow = diffMs <= fifteenMinutesMs;

    return isOwner && inWindow;
  }

  startEditComment(commentId: number): void {
    if (this.isClosed) return;

    const c = this.findComment(commentId);
    if (!c) return;
    this.editingCommentId = commentId;
    this.editingCreatedAt = c.createdAt;
    this.editedCommentText = c.text;
  }

  cancelEditComment(): void {
    this.editingCommentId = null;
    this.editingCreatedAt = null;
    this.editedCommentText = '';
  }

  saveEditComment(): void {
    if (!this.blog) return;
    if (this.editingCommentId=== null) return;

    const c = this.findComment(this.editingCommentId);
    if (!c) return;

    const text = (this.editedCommentText || '').trim();
    if (!text) return;
    const dto = { text };

    this.service.editComment(this.blog.id, c.id, dto).subscribe({
      next: () => {
        c.text = text;
        c.lastUpdatedAt = new Date().toISOString();
        this.editingCreatedAt = null;
        this.editingCommentId = null;
        this.editedCommentText = '';
      },
      error: (err: any) => console.error('Error updating comment', err)
    });
  }

  onDeleteComment(commentId: number): void {
    if (!this.blog) return;
    if (this.isClosed) return;

    this.service.deleteComment(this.blog.id, commentId).subscribe({
      next: () => {
        this.comments = this.comments.filter(c => c.id !== commentId);

        if (this.editingCommentId === commentId) {
          this.editingCommentId = null;
          this.editingCreatedAt = null;
          this.editedCommentText = '';
        }

        if (this.reportingCommentId === commentId) {
          this.reportingCommentId = null;
          this.reportInfo = '';
          this.reportReason = ReportReason.SPAM;
        }
      },
      error: (err: any) => console.error('Error deleting comment', err)
    });
  }

  loadVotes(): void {
    if (!this.blog) return;
    this.service.getVotes(this.blog.id).subscribe({
      next: (v: VoteResponse) => this.votes = v,
      error: (err: any) => console.error('Error loading votes', err)
    });
  }

  onVote(type: 1 | -1): void {
    if (!this.blog || !this.currentUser || !this.votes) return;
    if (this.isClosed) return;

    const currentVoteType = this.votes.userVote?.type;
    if (currentVoteType === type) {
      this.service.removeVote(this.blog.id).subscribe({
        next: (res: VoteResponse) => {
          this.votes = res;
        },
        error: (err: any) => {
          alert("Error removing vote.");
        }
      });
    } else {
      this.service.voteBlog(this.blog.id, type).subscribe({
        next: (res: VoteResponse) => {
          this.votes = res;
        },
        error: (err: any) => {
          alert("Error voting.");
        }
      });
    }
  }

  get isClosed() : boolean
  {
    return this.blog?.qualityStatus === BlogQualityStatus.CLOSED;
  }

  get qualityLabel(): string {
    switch (this.blog?.qualityStatus) {
      case BlogQualityStatus.CLOSED: return 'CLOSED (read-only)';
      case BlogQualityStatus.FAMOUS: return 'FAMOUS';
      case BlogQualityStatus.ACTIVE: return 'ACTIVE';
      default: return 'NONE';
    }
  }

  toggleLike(commentId: number): void {  
    if (!this.blog || this.isClosed) return;

    const c = this.findComment(commentId);
    if (!c) return;

    this.service.toggleCommentLike(this.blog.id, c.id).subscribe({
      next: (res) => {
        c.isLikedByMe = res.liked;
        c.likeCount = res.count;
      },
      error: (err) => console.error('Error toggling like', err)
    });
  }

  repostBlog(blogId: number | undefined): void {
    if (!blogId) return;
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostBlogId: blogId } });
  }

  canReportComment(c: Comment): boolean {
    return !!this.currentUser && c.userId !== this.currentUser.id;
  }

  onReportComment(commentId: number): void {
    if (!this.blog || !this.currentUser) return;

    const c = this.comments.find(x => x.id === commentId);
    if (!c) return;
    if (c.isReportedByMe) return;
    if (c.userId === this.currentUser.id) return;

    this.reportingCommentId = commentId;
    this.reportReason = ReportReason.SPAM;
    this.reportInfo = '';
   }

   cancelReport(): void {
    this.reportingCommentId = null;
    this.reportInfo = '';
    this.reportReason = ReportReason.SPAM;
  }

  submitReport(): void {
    if (this.reportingCommentId == null || !this.blog) return;

    const c = this.comments.find(x => x.id === this.reportingCommentId);
    if (!c) return;

    const dto: CommentReportCreate = {
      reason: this.reportReason,
      additionalInfo: (this.reportInfo || '').trim() || undefined
    };

    this.service.reportComment(this.blog.id, c.id, dto).subscribe({
      next: () => {
        c.isReportedByMe = true;
        this.cancelReport();
      },
      error: (err) => console.error('Error reporting comment', err)
    });
  }

  get visibleComments() {
    return (this.comments ?? []).filter(c => !c.isHidden);
  }

  private findComment(commentId: number): Comment | undefined {
    return this.comments.find(x => x.id === commentId);
  }

  getStatusLabel(): string {
    switch (this.blog?.status) {
      case 0: return 'Draft';
      case 1: return 'Published';
      case 2: return `Archived`;
      default: return 'Unknown';
    }
  }

  getStatusClass(): string {
    switch (this.blog?.status) {
      case 0: return 'status-draft';
      case 1: return 'status-published';
      case 2: return 'status-archived';
      default: return '';
    }
  }

  getQualityClass(): string {
    switch (this.blog?.qualityStatus) {
      case BlogQualityStatus.NONE: return 'quality-none';
      case BlogQualityStatus.ACTIVE: return 'quality-active';
      case BlogQualityStatus.FAMOUS: return 'quality-famous';
      case BlogQualityStatus.CLOSED: return 'quality-closed';
      default: return '';
    }
  }

  shouldShowStatusBadge(): boolean {
    if (!this.blog || !this.currentUser) return false;
    return this.blog.userId === this.currentUser.id || this.blog.status === 2;
  }

  toggleNewCommentSection(): void {
    this.showNewComment = true;
    setTimeout(() => {
      const element = document.querySelector('.new-comment');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const textarea = element.querySelector('textarea');
        if (textarea) {
          (textarea as HTMLElement).focus();
        }
      }
    }, 100);
  }

  goToUserProfile(userId: number): void {
    if (!this.currentUser) {
      this.router.navigate(['/stakeholders/user-profile', userId]);
      return;
    }
    if (userId === this.currentUser.id) {
      this.router.navigate(['/profile']); 
    } else {
      this.router.navigate(['/stakeholders/user-profile', userId]);
    }
  }

  toggleBookmark(): void {
    if (!this.blog || !this.currentUser) return;

    if (this.blog.isBookmarked) {
      this.service.removeBookmark(this.blog.id).subscribe({
        next: () => {
          this.blog.isBookmarked = false;
        },
        error: (err) => console.error('Error removing bookmark', err)
      });
    } else {
      this.service.bookmarkBlog(this.blog.id).subscribe({
        next: () => {
          this.blog.isBookmarked = true;
        },
        error: (err) => console.error('Error adding bookmark', err)
      });
    }
  }

  isOwnComment(comment: any): boolean {
    return comment.userId === this.currentUser?.id;
  }
  
}
