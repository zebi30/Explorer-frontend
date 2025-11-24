import { Component, OnInit } from '@angular/core';
import { ReviewAppService } from '../review-app.service';
import { ReviewApp } from '../model/review-app.model';

@Component({
  selector: 'xp-review-app-admin',
  templateUrl: './review-app-admin.component.html',
  styleUrls: ['./review-app-admin.component.css']
})
export class ReviewAppAdminComponent implements OnInit {

  reviews: ReviewApp[] = [];

  constructor(private reviewService: ReviewAppService) { }

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.reviewService.getAllReviews().subscribe({
      next: (result: ReviewApp[]) => {
        this.reviews = result;
      }
    });
  }
}

