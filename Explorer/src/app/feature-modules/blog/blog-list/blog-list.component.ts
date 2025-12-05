import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';

@Component({
  selector: 'xp-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.css']
})
export class BlogListComponent implements OnInit {
  blog: Blog[] = [];
  selectedBlog: Blog;
  shouldRenderBlogForm: boolean = false;
  currentUser: User | null = null;

  constructor(private service: BlogService, private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => this.currentUser = user);
    this.getAllBlogs();
  }

  getUsersBlogs(): void {
    this.service.getUsersBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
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

  removeMarkdown(text: string): string {
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1')  
      .replace(/\*(.*?)\*/g, '$1')     
      .replace(/`(.*?)`/g, '$1')       
      .replace(/\[(.*?)\]\(.*?\)/g, '$1'); 
  }

  getAllBlogs(): void {
    this.service.getAllBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
      },
      error: () => {
      }
    })
  }
}
