import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { VoteResponse } from '../model/vote-response.model';
import { environment } from 'src/env/environment';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';

interface BlogWithVotes extends Blog {
  votes?: VoteResponse;
}

@Component({
  selector: 'app-blog-bookmarked',
  templateUrl: './blog-bookmarked.component.html',
  styleUrls: ['./blog-bookmarked.component.css']
})
export class BlogBookmarkedComponent implements OnInit {
  savedBlogs: BlogWithVotes[] = [];
  isLoading: boolean = false;
  apiRoot = environment.apiRoot;
  currentUser: User | null = null;
  totalCount: number = 0;
  pageSize: number = 6;
  pageIndex: number = 0;

  constructor(
    private blogService: BlogService, 
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.user$.subscribe(user => this.currentUser = user);
    this.loadSavedBlogs();
  }

  loadSavedBlogs(): void {
    this.isLoading = true;
    this.blogService.getSavedBlogs().subscribe({
      next: (blogs: Blog[]) => {
        this.savedBlogs = blogs;
        this.totalCount = blogs.length;
        this.loadAllVotes();
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  loadAllVotes(): void {
    this.savedBlogs.forEach(b => {
      if (b.id) {
        this.blogService.getVotes(b.id).subscribe({
          next: v => b.votes = v,
          error: err => console.error('Error loading votes', err)
        });
      }
    });
  }

  onPageChange(event: any): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  parseBlogText(description: string): string {
    try {
      const blocks = JSON.parse(description);
      if (!Array.isArray(blocks)) return description;
      return blocks
        .filter(b => b.type === 'text')
        .map(b => this.stripHtmlTags(b.content))
        .join(' ');
    } catch {
      return description; 
    }
  }

  stripHtmlTags(html: string): string {
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  removeBookmark(event: Event, blogId: number): void {
    event.stopPropagation();
    this.blogService.removeBookmark(blogId).subscribe({
      next: () => {
        this.savedBlogs = this.savedBlogs.filter(b => b.id !== blogId);
      }
    });
  }

  viewDetails(id: number | undefined): void {
    if (id) this.router.navigate(['/blog', id]);
  }

  goBack(): void {
    this.router.navigate(['/blog']);
  }

  goToUserProfile(userId: number, event: Event): void {
    event.stopPropagation();
    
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
}