import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog, Comment } from '../model/blog.model';
import { ActivatedRoute } from '@angular/router';
import { environment } from 'src/env/environment';
import { Router } from '@angular/router'; 
import { VoteResponse, VoteTypeDto } from '../model/vote-response.model';

@Component({
  selector: 'xp-blog-details',
  templateUrl: './blog-details.component.html',
  styleUrls: ['./blog-details.component.css']
})
export class BlogDetailsComponent implements OnInit {
  blog: Blog;
  selectedBlog: Blog;
  shouldRenderBlogForm: boolean = false;
  shouldEdit: boolean = false;
  apiRoot = environment.apiRoot;
  currentUser: User | null = null;
  isEditingDescription = false;
  editedDescription = "";
  shouldEdit = false;

  constructor(private route: ActivatedRoute, private service: BlogService, private router: Router) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => this.currentUser = user);
    this.getBlog();
  }

  getBlog(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.service.getBlogById(id).subscribe({
      next: (result: Blog) => {
        this.blog = result;
        this.loadComments(this.blog.id);
        this.editingIndex = null;
        this.editedCommentText = '';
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
  
}
