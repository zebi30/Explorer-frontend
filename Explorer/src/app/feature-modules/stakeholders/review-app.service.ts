import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { ReviewApp } from './model/review-app.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';

@Injectable({
  providedIn: 'root'
})
export class ReviewAppService {

  private readonly baseUrl = environment.apiHost + 'review-app';

  constructor(private http: HttpClient) { }

  getUserReviews(): Observable<ReviewApp[]> {
    return this.http.get<ReviewApp[]>(`${this.baseUrl}/user`);
  }

  createReview(review: Partial<ReviewApp>): Observable<ReviewApp> {
    const body = {
      rating: review.rating,
      comment: review.comment
    };
    return this.http.post<ReviewApp>(this.baseUrl, body);
  }

  updateReview(id: number, review: Partial<ReviewApp>): Observable<ReviewApp> {
    const body = {
      rating: review.rating,
      comment: review.comment
    };
    return this.http.put<ReviewApp>(`${this.baseUrl}/${id}`, body);
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`, {
      responseType: 'text' as 'json'
    });
  }

  getAllReviews(): Observable<ReviewApp[]> {
    return this.http.get<ReviewApp[]>(`${this.baseUrl}/all`);
  }

  getPagedReviews(page: number, pageSize: number): Observable<PagedResults<ReviewApp>> {
    return this.http.get<PagedResults<ReviewApp>>(
      `${this.baseUrl}/paged?page=${page}&pageSize=${pageSize}`
    );
  }
}
