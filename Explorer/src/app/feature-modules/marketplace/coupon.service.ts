import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/env/environment';
import { Coupon, CreateCouponDto } from './model/coupon.model';

@Injectable({
  providedIn: 'root'
})
export class CouponService {
  private readonly baseUrl = `${environment.apiHost}author/coupons`;
  private couponsSubject = new BehaviorSubject<Coupon[]>([]);
  coupons$ = this.couponsSubject.asObservable();

  constructor(private http: HttpClient) { }

  // Author operations
  createCoupon(authorId: number, dto: CreateCouponDto): Observable<Coupon> {
    return this.http.post<Coupon>(`${this.baseUrl}`, dto).pipe(
      tap(coupon => {
        const current = this.couponsSubject.value;
        this.couponsSubject.next([...current, coupon]);
      }),
      catchError(this.handleError)
    );
  }

  updateCoupon(couponId: number, dto: CreateCouponDto): Observable<Coupon> {
    return this.http.put<Coupon>(`${this.baseUrl}/${couponId}`, dto).pipe(
      tap(updatedCoupon => {
        const current = this.couponsSubject.value;
        const updated = current.map(c => c.id === couponId ? updatedCoupon : c);
        this.couponsSubject.next(updated);
      }),
      catchError(this.handleError)
    );
  }

  deleteCoupon(couponId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${couponId}`).pipe(
      tap(() => {
        const current = this.couponsSubject.value;
        this.couponsSubject.next(current.filter(c => c.id !== couponId));
      }),
      catchError(this.handleError)
    );
  }

  getByAuthor(authorId: number): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(`${this.baseUrl}/by-author/${authorId}`).pipe(
      tap(coupons => this.couponsSubject.next(coupons)),
      catchError(this.handleError)
    );
  }

  getCoupon(couponId: number): Observable<Coupon> {
    return this.http.get<Coupon>(`${this.baseUrl}/${couponId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Tourist operations - validate coupon by code
  validateCoupon(code: string): Observable<Coupon | null> {
    const touristCouponUrl = `${environment.apiHost}tourist/shopping-cart/validate-coupon/${code}`;
    return this.http.get<Coupon | null>(touristCouponUrl).pipe(
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Coupon service error:', error);
    return throwError(() => error);
  };
}
