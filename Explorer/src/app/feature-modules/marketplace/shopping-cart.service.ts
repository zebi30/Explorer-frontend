import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { ShoppingCart, TourPurchaseToken } from './model/shopping-cart.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class ShoppingCartService {
  private baseRoute = environment.apiHost + 'tourist/shopping-cart';
  private cartSubject = new BehaviorSubject<ShoppingCart | null>(null);
  cart$ = this.cartSubject.asObservable();

  constructor(private http: HttpClient) { }

  getCart(): Observable<ShoppingCart> {
    return this.http.get<ShoppingCart>(this.baseRoute).pipe(
      tap(cart => this.cartSubject.next(cart)),
      catchError(this.handleError)
    );
  }

  addToCart(tourId: number): Observable<ShoppingCart> {
    return this.http.post<ShoppingCart>(`${this.baseRoute}/items/${tourId}`, {}).pipe(
      tap(cart => this.cartSubject.next(cart)),
      catchError(this.handleError)
    );
  }

  removeFromCart(tourId: number): Observable<ShoppingCart> {
    return this.http.delete<ShoppingCart>(`${this.baseRoute}/items/${tourId}`).pipe(
      tap(cart => this.cartSubject.next(cart)),
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Shopping cart API error:', error);
    return throwError(() => error);
  };
  checkout(): Observable<TourPurchaseToken[]> {
    return this.http.post<TourPurchaseToken[]>(`${this.baseRoute}/checkout`, {}).pipe(
      tap(() => {
        // Reset cart after successful checkout
        this.cartSubject.next({ id: 0, touristId: 0, items: [], totalPrice: 0 });
      }),
      catchError(this.handleError)
    );
  }

  checkoutWithCoupon(couponCode: string): Observable<TourPurchaseToken[]> {
    return this.http.post<TourPurchaseToken[]>(`${this.baseRoute}/checkout-with-coupon`, { couponCode }).pipe(
      tap(() => {
        // Reset cart after successful checkout
        this.cartSubject.next({ id: 0, touristId: 0, items: [], totalPrice: 0 });
      }),
      catchError(this.handleError)
    );
  }

  previewCheckoutWithCoupon(couponCode: string): Observable<any> {
    return this.http.post<any>(`${this.baseRoute}/checkout-preview-with-coupon`, { couponCode }).pipe(
      catchError(this.handleError)
    );
  }

  purchaseBundle(bundleId: number): Observable<any> {
    return this.http.post<any>(`${this.baseRoute}/purchase-bundle/${bundleId}`, {}).pipe(
      catchError(this.handleError)
    );
  }
}
