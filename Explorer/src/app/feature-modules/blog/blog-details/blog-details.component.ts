import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { ActivatedRoute } from '@angular/router';
import { environment } from 'src/env/environment';
import { Router } from '@angular/router'; 
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { VoteResponse, VoteTypeDto } from '../model/vote-response.model';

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
  votes: VoteResponse | null = null;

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
        this.loadVotes();
      },
      error: () => {
        console.error('Blog not found.');
      }
    });
  }

  deleteBlog(id: number): void {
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
    if (this.blog.status !== 1) {
      console.error('Only posted blogs can be archived.');
      return;
    }
    
    this.service.archiveBlog(id).subscribe({
      next: () => {
        console.log('Blog archived.');
        this.getBlog(); 
      },
      error: (err) => {
        console.error('Error archiving blog', err);
      }
    });
  }

  onEditClicked(blog: Blog): void {
    this.selectedBlog = blog;

    if(blog.status === 0) {
      this.shouldEdit = true;
    } 
    else if(blog.status === 1) {
      this.isEditingDescription = true;
      this.editedDescription = blog.description;
    }
  }

  saveDescription() {
    if (!this.blog) return;

    this.service.updateBlogDescription(this.blog.id, this.editedDescription).subscribe({
      next: (updatedBlog) => {
        this.blog!.description = updatedBlog.description;
        this.isEditingDescription = false;
      },
      error: (err) => {
        console.error('Error updating description', err);
      }
    });
  }

  loadVotes(): void {
    if (!this.blog) return;
    this.service.getVotes(this.blog.id).subscribe({
      next: v => this.votes = v,
      error: err => console.error('Error loading votes', err)
    });
  }

  onVote(type: 1 | -1): void {
    if (!this.blog || !this.currentUser || !this.votes) return;

    const currentVoteType = this.votes.userVote?.type;
    if (currentVoteType === type) {
      this.service.removeVote(this.blog.id).subscribe({
        next: res => {
          this.votes = res;
        },
        error: (err) => {
          alert("Error removing vote.");
        }
      });
    } else {
      this.service.voteBlog(this.blog.id, type).subscribe({
        next: res => {
          this.votes = res;
        },
        error: (err) => {
          alert("Error voting.");
        }
      });
    }
  }
}
