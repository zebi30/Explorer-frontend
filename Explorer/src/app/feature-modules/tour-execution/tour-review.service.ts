import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { TourReview } from './model/tour-review.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';

@Injectable({
    providedIn: 'root'
})
export class TourReviewService {

    constructor(private http: HttpClient) { }

    // Dobavi sve review-e trenutnog korisnika
    getReviews(userId: number): Observable<TourReview[]> {
        return this.http.get<TourReview[]>(environment.apiHost + 'tourist/tour-reviews');
    }

    // NOVO: Dobavi sve review-e za određenu turu
    getReviewsByTour(tourId: number): Observable<TourReview[]> {
        return this.http.get<TourReview[]>(environment.apiHost + 'tourist/tour-reviews/tour/' + tourId);
    }

    createReview(review: TourReview): Observable<TourReview> {
        return this.http.post<TourReview>(environment.apiHost + 'tourist/tour-reviews', review);
    }

    updateReview(review: TourReview): Observable<TourReview> {
        return this.http.put<TourReview>(environment.apiHost + 'tourist/tour-reviews/' + review.id, review);
    }

    deleteReview(id: number): Observable<TourReview> {
        return this.http.delete<TourReview>(environment.apiHost + 'tourist/tour-reviews/' + id);
    }

    // DODANO: Mark as helpful
    markAsHelpful(reviewId: number): Observable<{ helpfulCount: number }> {
        return this.http.post<{ helpfulCount: number }>(environment.apiHost + 'tourist/tour-reviews/' + reviewId + '/helpful', {});
    }

    // DODANO: Remove helpful vote
    removeHelpful(reviewId: number): Observable<{ helpfulCount: number }> {
        return this.http.delete<{ helpfulCount: number }>(environment.apiHost + 'tourist/tour-reviews/' + reviewId + '/helpful');
    }

    // DODANO: Get helpful status
    getHelpfulStatus(reviewId: number): Observable<{ helpfulCount: number; hasVoted: boolean }> {
        return this.http.get<{ helpfulCount: number; hasVoted: boolean }>(environment.apiHost + 'tourist/tour-reviews/' + reviewId + '/helpful');
    }
}