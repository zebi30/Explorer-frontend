import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { ActivatedRoute } from '@angular/router';
import { environment } from 'src/env/environment';
import { Router } from '@angular/router'; 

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

  constructor(private route: ActivatedRoute, private service: BlogService, private router: Router) { }

  ngOnInit(): void {
    this.getBlog();
  }

  getBlog(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.service.getBlogById(id).subscribe({
      next: (result: Blog) => {
        this.blog = result;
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
    this.shouldRenderBlogForm = true;
    this.shouldEdit = true;
  }
}
