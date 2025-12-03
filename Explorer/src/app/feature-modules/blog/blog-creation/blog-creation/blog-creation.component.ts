import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'xp-blog-creation',
  templateUrl: './blog-creation.component.html',
  styleUrls: ['./blog-creation.component.css']
})
export class BlogCreationComponent {
  constructor(private router: Router) {}

  onBlogCreated() {
    this.router.navigate(['/blogs']);
  }
}
