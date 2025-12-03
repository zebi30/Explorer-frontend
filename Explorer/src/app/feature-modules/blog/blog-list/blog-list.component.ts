import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { Router } from '@angular/router';

@Component({
  selector: 'xp-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.css']
})
export class BlogListComponent implements OnInit {
  blog: Blog[] = [];
  selectedBlog: Blog;
  shouldRenderBlogForm: boolean = false;

  constructor(private service: BlogService, private router: Router) { }

  ngOnInit(): void {
    this.getBlog();
  }

  getBlog(): void {
    this.service.getUserBlogs().subscribe({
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
    this.shouldRenderBlogForm = true;
  }

  removeMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')  
    .replace(/\*(.*?)\*/g, '$1')     
    .replace(/`(.*?)`/g, '$1')       
    .replace(/\[(.*?)\]\(.*?\)/g, '$1'); 
  }

  showAllBlogs(): void {
    this.service.getUserBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
      },
      error: () => {
      }
    })
  }

  showMyBlogs(): void {
    this.service.getUserBlogs().subscribe({
      next: (result: Blog[]) => {
        this.blog = result;
      },
      error: () => {
      }
    })
  }
}
