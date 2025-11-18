import { Component, OnInit } from '@angular/core';
import { BlogService } from '../blog.service';
import { Blog } from '../model/blog.model';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'xp-blog-details',
  templateUrl: './blog-details.component.html',
  styleUrls: ['./blog-details.component.css']
})
export class BlogDetailsComponent implements OnInit {
  blog: Blog;

  constructor(private route: ActivatedRoute, private service: BlogService) { }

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
        console.error('Blog not found');
      }
    });
  }
}
