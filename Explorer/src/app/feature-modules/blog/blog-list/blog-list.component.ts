import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog, BlogSortBy, SortDirection } from '../model/blog.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { VoteResponse } from '../model/vote-response.model';
import { BlogQualityStatus } from '../model/blog-quality-status.enum';
import { environment } from 'src/env/environment';
import { BlogLocationId, BlogLocation } from '../model/blog-location.model';
import { ActivatedRoute } from '@angular/router';

interface BlogWithVotes extends Blog {
  votes?: VoteResponse;
}

@Component({
  selector: 'xp-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.css']
})
export class BlogListComponent implements OnInit {
  blog: BlogWithVotes[] = [];
  selectedBlog: Blog;
  shouldRenderBlogForm: boolean = false;
  currentUser: User | null = null;
  commentCounts: { [blogId: number]: number } = {};
  blogs: Blog[] = [];
  selectedQuality: string = '';
  currentTab: string = 'Explore';
  selectedTabIndex: number = 0;
  apiRoot = environment.apiRoot;
  topPicks: any[] = [];
  latestStories: any[] = [];
  currentYear: number = new Date().getFullYear();
  totalCount: number = 0;
  pageSize: number = 6;
  pageIndex: number = 0;
  blogFilter = {
    QualityStatus: null as BlogQualityStatus | null,
    LocationId: null as number | null,
    MinComments: null as number | null,
    MinScore: null as number | null,
    SortBy: BlogSortBy.CREATEDAT,
    SortDirection: SortDirection.DESC
  };
  BlogQualityStatus = BlogQualityStatus;
  BlogSortBy = BlogSortBy;
  SortDirection = SortDirection;
  locations: BlogLocationId[] = [];

  constructor(private service: BlogService, private router: Router, private authService: AuthService, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => this.currentUser = user);
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');

    if (tabParam === 'myposts') {
      this.selectedTabIndex = 2;
      this.currentTab = 'My Posts';
      this.getUsersBlogs();
    } else {
      this.selectedTabIndex = 0;
      this.currentTab = 'Explore';
      this.getAllBlogs();
    }
    this.loadLocations();
    
  }

  getUsersBlogs(): void {
    this.service.getUsersBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
        this.loadAllVotes();
      },
      error: () => {
      }
    })
  }

  onBlogClicked(blog: Blog): void {
    this.router.navigate(['/blog', blog.id]);
  }

  onAddClicked(): void {
    this.router.navigate(['/blog/create']);
  }

  getAllBlogs(): void {
    this.service.getAllBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
        this.loadAllVotes();
      },
      error: () => {
      }
    })
  }

  loadAllVotes(): void {
    let loadedCount = 0;
    this.blog.forEach(b => {
      if (b.id) {
        this.service.getVotes(b.id).subscribe({
          next: v => {
            b.votes = v;
            loadedCount++;
            if (loadedCount === this.blog.length) {
              this.updateTopPicks();
            }
          },
          error: err => console.error('Error loading votes', err)
        });
      }
    });
  }

  applyFilters(): void {
    const params: any = {};

    Object.entries(this.blogFilter).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        params[key] = value;
      }
    });

    this.service.getFilteredBlogs(params).subscribe({
      next: (res) => {

        this.latestStories = res;
        this.totalCount = res.length;
        this.pageIndex = 0;
      },
      error: err => console.error(err)
    });
  }

  clearFilters(): void {
    this.blogFilter = {
      QualityStatus: null,
      LocationId: null,
      MinComments: null,
      MinScore: null,
      SortBy: BlogSortBy.CREATEDAT,
      SortDirection: SortDirection.ASC
    };

    this.applyFilters();
  }

  goToUserProfile(userId: number, event: Event): void {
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

  onTabChange(event: any): void {
      const tabIndices: { [key: number]: string } = {
          0: 'Explore',
          1: 'Following',
          2: 'My Posts'
      };

      this.currentTab = tabIndices[event.index];

      if (this.currentTab === 'Explore') {
          this.getAllBlogs();
      } else if (this.currentTab === 'Following') {
          this.getFollowingBlogs();
      } else if (this.currentTab === 'My Posts') {
          this.getUsersBlogs();
      }
  }

  getFollowingBlogs(): void {
    this.service.getFollowingBlogs().subscribe({
          next: (result: Blog[]) => {
              this.blog = result;
              
              this.loadAllVotes();
              this.blog.forEach(b => {
                  this.service.getComments(b.id!).subscribe(cs => {
                      this.commentCounts[b.id!] = cs.length;
                  });
              });
          },
          error: (err) => {
              console.error('Error loading followers blogs.', err);
          }
    });
  }

  updateTopPicks(): void {
    if (!this.blog) return;
    
    this.topPicks = [...this.blog]
        .sort((a: any, b: any) => (b.votes?.upvotes || 0) - (a.votes?.upvotes || 0))
        .slice(0, 3);

    this.latestStories = this.blog
        .sort((a, b) => {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

    this.totalCount = this.latestStories.length;
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  repostBlog(blogId: number): void {
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostBlogId: blogId } });
  }

  onPageChange(event: any): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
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

  private loadLocations(): void {
    this.service.getLocations().subscribe({
      next: (res: BlogLocationId[]) => this.locations = res,
      error: () => {}
    });
  }

  onSavedClicked(): void {
    this.router.navigate(['blog/bookmarked']); 
  }

}