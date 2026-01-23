import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { TourExecutionService } from '../tour-execution.service';
import { TourReviewService } from '../tour-review.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { TourExecution, TourExecutionStatus, TourExecutionResultDto } from '../model/tour-execution.model';
import { TourReview } from '../model/tour-review.model';
import { User } from 'src/app/infrastructure/auth/model/user.model';

@Component({
    selector: 'xp-tour-reviews',
    templateUrl: './tour-reviews.component.html',
    styleUrls: ['./tour-reviews.component.scss']
})
export class TourReviewsComponent implements OnInit {

    toursToReview: TourExecutionResultDto[] = [];
    reviews: TourReview[] = [];
    user: User | undefined;

    isEvaluating: boolean = false;
    editingReview: TourReview | null = null;
    selectedExecution: TourExecutionResultDto | null = null;

    reviewForm = new FormGroup({
        rating: new FormControl(5, [Validators.required, Validators.min(1), Validators.max(5)]),
        comment: new FormControl('', [Validators.required]),
        pictureUrl: new FormControl('')
    });

    constructor(
        private executionService: TourExecutionService,
        private reviewService: TourReviewService,
        private authService: AuthService
    ) { }

    ngOnInit(): void {
        this.authService.user$.subscribe(user => {
            this.user = user;
            if (this.user && this.user.id !== 0) {
                this.loadData();
            }
        });
    }

    loadData(): void {
        // 1. Get all reviews by user
        this.reviewService.getReviews(this.user!.id).subscribe({
            next: (result) => {
                this.reviews = result;
                this.loadExecutions();
            },
            error: () => {
                // Handle error or just load executions
                this.loadExecutions();
            }
        });
    }

    loadExecutions(): void {
        // 2. Get all executions to filter
        this.executionService.getExecutions().subscribe(result => {
            const allExecutions = result || [];

            this.toursToReview = allExecutions.filter(ex => {
                // Check if already reviewed
                const alreadyReviewed = this.reviews.some(r => r.tourId === ex.tourId);
                if (alreadyReviewed) return false;

                // Check completion %
                if (ex.progressPercentage <= 35) return false;

                // Check time elapsed
                const lastActivity = new Date(ex.lastActivity);
                const oneWeekAgo = new Date();
                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

                if (lastActivity < oneWeekAgo) return false;

                return true;
            });
        });
    }

    getCompletionPercentage(execution: TourExecutionResultDto): number {
        return execution.progressPercentage;
    }

    onReviewClick(execution: TourExecutionResultDto): void {
        this.selectedExecution = execution;
        this.editingReview = null;
        this.reviewForm.reset({ rating: 5, comment: '', pictureUrl: '' });
        this.isEvaluating = true;
    }

    onEditClick(review: TourReview): void {
        this.editingReview = review;
        this.selectedExecution = null;
        this.reviewForm.setValue({
            rating: review.rating,
            comment: review.comment,
            pictureUrl: review.pictureUrl || ''
        });
        this.isEvaluating = true;
    }

    cancelReview(): void {
        this.isEvaluating = false;
        this.editingReview = null;
        this.selectedExecution = null;
    }

    submitReview(): void {
        if (this.reviewForm.invalid) return;

        const formValues = this.reviewForm.value;
        const pictureUrl = formValues.pictureUrl || '';

        if (this.editingReview) {
            // Update
            const updatedReview: TourReview = {
                ...this.editingReview,
                rating: formValues.rating || 5,
                comment: formValues.comment || '',
                pictureUrl: pictureUrl,
                updatedAt: new Date()
            };

            this.reviewService.updateReview(updatedReview).subscribe(() => {
                this.isEvaluating = false;
                this.loadData(); // Reload
            });
        } else if (this.selectedExecution) {
            // Create
            const newReview: TourReview = {
                userId: this.user!.id,
                tourId: this.selectedExecution.tourId,
                rating: formValues.rating || 5,
                comment: formValues.comment || '',
                completedPercent: this.getCompletionPercentage(this.selectedExecution),
                pictureUrl: pictureUrl,
                createdAt: new Date()
            };

            this.reviewService.createReview(newReview).subscribe(() => {
                this.isEvaluating = false;
                this.loadData();
            });
        }
    }
}
