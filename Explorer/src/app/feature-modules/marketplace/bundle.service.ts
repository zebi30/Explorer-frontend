import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/env/environment';
import { Bundle, CreateBundleDto, UpdateBundleDto } from './model/bundle.model';

@Injectable({
  providedIn: 'root'
})
export class BundleService {
  private readonly baseUrl = `${environment.apiHost}author/bundles`;
  private bundlesSubject = new BehaviorSubject<Bundle[]>([]);
  bundles$ = this.bundlesSubject.asObservable();

  constructor(private http: HttpClient) { }

  // Author operations
  createBundle(authorId: number, dto: CreateBundleDto): Observable<Bundle> {
    return this.http.post<Bundle>(`${this.baseUrl}`, dto).pipe(
      tap(bundle => {
        const current = this.bundlesSubject.value;
        this.bundlesSubject.next([...current, bundle]);
      }),
      catchError(this.handleError)
    );
  }

  updateBundle(bundleId: number, dto: UpdateBundleDto): Observable<Bundle> {
    return this.http.put<Bundle>(`${this.baseUrl}/${bundleId}`, dto).pipe(
      tap(updatedBundle => {
        const current = this.bundlesSubject.value;
        const updated = current.map(b => b.id === bundleId ? updatedBundle : b);
        this.bundlesSubject.next(updated);
      }),
      catchError(this.handleError)
    );
  }

  deleteBundle(bundleId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${bundleId}`).pipe(
      tap(() => {
        const current = this.bundlesSubject.value;
        this.bundlesSubject.next(current.filter(b => b.id !== bundleId));
      }),
      catchError(this.handleError)
    );
  }

  publishBundle(bundleId: number): Observable<Bundle> {
    return this.http.post<Bundle>(`${this.baseUrl}/${bundleId}/publish`, {}).pipe(
      tap(updatedBundle => {
        const current = this.bundlesSubject.value;
        const updated = current.map(b => b.id === bundleId ? updatedBundle : b);
        this.bundlesSubject.next(updated);
      }),
      catchError(this.handleError)
    );
  }

  archiveBundle(bundleId: number): Observable<Bundle> {
    return this.http.post<Bundle>(`${this.baseUrl}/${bundleId}/archive`, {}).pipe(
      tap(updatedBundle => {
        const current = this.bundlesSubject.value;
        const updated = current.map(b => b.id === bundleId ? updatedBundle : b);
        this.bundlesSubject.next(updated);
      }),
      catchError(this.handleError)
    );
  }

  getByAuthor(authorId: number): Observable<Bundle[]> {
    console.log(`Calling API: ${this.baseUrl}`);
    return this.http.get<Bundle[]>(`${this.baseUrl}`).pipe(
      tap(bundles => {
        console.log('Received bundles:', bundles);
        this.bundlesSubject.next(bundles);
      }),
      catchError(this.handleError)
    );
  }

  // Tourist operations
  getPublished(): Observable<Bundle[]> {
    // Try different possible endpoints
    return this.http.get<Bundle[]>(`${environment.apiHost}tourist/bundles`).pipe(
      catchError(this.handleError)
    );
  }

  getBundle(bundleId: number): Observable<Bundle> {
    return this.http.get<Bundle>(`${environment.apiHost}tourist/bundles/${bundleId}`).pipe(
      catchError(this.handleError)
    );
  }

  getBundleForAuthor(bundleId: number): Observable<Bundle> {
    return this.http.get<Bundle>(`${this.baseUrl}/${bundleId}`).pipe(
      catchError(this.handleError)
    );
  }

  getTotalToursPrice(tourIds: number[]): Observable<number> {
    return this.http.post<number>(`${this.baseUrl}/total-price`, { tourIds }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Bundle service error:', error);
    return throwError(() => error);
  };
}
