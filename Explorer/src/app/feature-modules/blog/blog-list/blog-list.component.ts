import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { VoteResponse } from '../model/vote-response.model';
import { BlogQualityStatus } from '../model/blog-quality-status.enum';
import { environment } from 'src/env/environment';
import { BlogLocation } from '../model/blog-location.model';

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
  apiRoot = environment.apiRoot;
  topPicks: any[] = [];
  latestStories: any[] = [];
  currentYear: number = new Date().getFullYear();
  totalCount: number = 0;
  pageSize: number = 6;
  pageIndex: number = 0;

  constructor(private service: BlogService, private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => this.currentUser = user);
    this.getAllBlogs();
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

        this.blog.forEach(b => {
          this.service.getComments(b.id).subscribe(cs => {
            this.commentCounts[b.id] = cs.length;
          });
        });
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

  filterByQuality() {
      let filteredResults = [...this.blog];

      if (this.selectedQuality) {
          let selectedEnum: BlogQualityStatus;

          switch(this.selectedQuality.toLowerCase()) {
              case 'active':
                  selectedEnum = BlogQualityStatus.ACTIVE;
                  break;
              case 'famous':
                  selectedEnum = BlogQualityStatus.FAMOUS;
                  break;
              default:
                  selectedEnum = BlogQualityStatus.NONE;
          }

          filteredResults = filteredResults.filter(b => b.qualityStatus === selectedEnum);
      }

      this.latestStories = filteredResults.sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      this.totalCount = this.latestStories.length;
      this.pageIndex = 0; 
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
    this.currentTab = event.tab.textLabel;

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

}