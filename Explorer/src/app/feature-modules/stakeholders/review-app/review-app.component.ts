import { Component, OnInit } from '@angular/core';
import { ReviewAppService } from '../review-app.service';
import { ReviewApp } from '../model/review-app.model';

@Component({
  selector: 'xp-review-app',
  templateUrl: './review-app.component.html',
  styleUrls: ['./review-app.component.scss']
})
export class ReviewAppComponent implements OnInit {

  review: ReviewApp | undefined;
  rating = 5;
  comment = '';
  ratingError = '';
  loading = false;

  constructor(private reviewService: ReviewAppService) { }

  ngOnInit(): void {
    this.loadUserReview();
  }

  loadUserReview(): void {
    this.loading = true;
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
        this.loading = false;
      }
    });
  }

  create(): void {
    if (!this.isRatingValid()) {
      this.ratingError = 'Rating must be between 1 and 5.';
      return;
    }
    this.ratingError = '';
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
    if (!this.isRatingValid()) {
      this.ratingError = 'Rating must be between 1 and 5.';
      return;
    }
    this.ratingError = '';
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

  isRatingValid(): boolean {
    return this.rating >= 1 && this.rating <= 5;
  }
}
