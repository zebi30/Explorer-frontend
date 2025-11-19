import { Component, OnInit } from '@angular/core';
import { ReviewAppService } from '../review-app.service';
import { ReviewApp } from '../model/review-app.model';

@Component({
  selector: 'xp-review-app',
  templateUrl: './review-app.component.html',
  styleUrls: ['./review-app.component.css']
})
export class ReviewAppComponent implements OnInit {

  review: ReviewApp | undefined;
  rating = 5;
  comment = '';

  constructor(private reviewService: ReviewAppService) { }

  ngOnInit(): void {
    this.loadUserReview();
  }

  loadUserReview(): void {
    this.reviewService.getUserReviews().subscribe({
      next: (reviews: ReviewApp[]) => {
        this.review = reviews.length > 0 ? reviews[0] : undefined;
        if (this.review) {
          this.rating = this.review.rating;
          this.comment = this.review.comment || '';
        } else {
          this.rating = 5;
          this.comment = '';
        }
      }
    });
  }

  create(): void {
    this.reviewService.createReview({
      rating: this.rating,
      comment: this.comment
    }).subscribe({
      next: () => this.loadUserReview()
    });
  }

  update(): void {
    if (!this.review) {
      return;
    }
    this.reviewService.updateReview(this.review.id, {
      rating: this.rating,
      comment: this.comment
    }).subscribe({
      next: () => this.loadUserReview()
    });
  }

  delete(): void {
    if (!this.review) {
      return;
    }
    this.reviewService.deleteReview(this.review.id).subscribe({
      next: () => {
        window.location.reload();
      }
    });
  }
}
