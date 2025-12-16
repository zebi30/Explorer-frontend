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

    getReviews(userId: number): Observable<PagedResults<TourReview>> {
        return this.http.get<PagedResults<TourReview>>(environment.apiHost + 'tourist/tour-reviews');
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
}
