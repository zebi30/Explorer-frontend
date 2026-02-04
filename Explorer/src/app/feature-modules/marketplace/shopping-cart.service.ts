import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ShoppingCart, TourPurchaseToken } from './model/shopping-cart.model';
import { environment } from 'src/env/environment';
import { TokenStorage } from 'src/app/infrastructure/auth/jwt/token.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { JwtHelperService } from '@auth0/angular-jwt';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';

@Injectable({
  providedIn: 'root'
})
export class ShoppingCartService {
  private baseRoute = environment.apiHost + 'tourist/shopping-cart';
  private cartSubject = new BehaviorSubject<ShoppingCart | null>(null);
  cart$ = this.cartSubject.asObservable();

  constructor(
    private http: HttpClient,
    private tokenStorage: TokenStorage,
    private authService: AuthService,
    private notifier: NotificationUiService
  ) { }

  private ensureTouristAccess(action: string): boolean {
    const user = this.authService.user$.value;
    if (!user || user.role !== 'tourist') {
      this.notifier.notifyInfo(`${action} is only available to tourists`);
      return false;
    }
    return true;
  }

  getCart(): Observable<ShoppingCart> {
    if (!this.ensureTouristAccess('Loading shopping cart')) {
      const emptyCart = { id: 0, touristId: 0, items: [], totalPrice: 0 };
      this.cartSubject.next(emptyCart);
      return of(emptyCart);
    }
    return this.http.get<ShoppingCart>(this.baseRoute).pipe(
      tap(cart => this.cartSubject.next(cart))
    );
  }

  addToCart(tourId: number): Observable<ShoppingCart> {
    if (!this.ensureTouristAccess('Adding tour to cart')) {
      return of({ id: 0, touristId: 0, items: [], totalPrice: 0 });
    }
    return this.http.post<ShoppingCart>(`${this.baseRoute}/items/${tourId}`, {}).pipe(
      tap(cart => this.cartSubject.next(cart))
    );
  }

  removeFromCart(tourId: number): Observable<ShoppingCart> {
    if (!this.ensureTouristAccess('Removing tour from cart')) {
      return of({ id: 0, touristId: 0, items: [], totalPrice: 0 });
    }
    return this.http.delete<ShoppingCart>(`${this.baseRoute}/items/${tourId}`).pipe(
      tap(cart => this.cartSubject.next(cart))
    );
  }

  addBundleToCart(bundleId: number): Observable<ShoppingCart> {
    return this.http.post<ShoppingCart>(`${this.baseRoute}/bundles/${bundleId}`, {}).pipe(
      tap(cart => this.cartSubject.next(cart)),
      // Ensure cart state is refreshed from backend after bundle add
      // in case the POST response omits expanded items
      // Fetch latest cart and push to subject
      tap(() => {
        this.getCart().subscribe();
      }),
      catchError(this.handleError)
    );
  }

  removeBundleFromCart(bundleId: number): Observable<ShoppingCart> {
    return this.http.delete<ShoppingCart>(`${this.baseRoute}/bundles/${bundleId}`).pipe(
      tap(cart => this.cartSubject.next(cart)),
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Shopping cart API error:', error);
    return throwError(() => error);
  };
  checkout(): Observable<TourPurchaseToken[]> {
    if (!this.ensureTouristAccess('Creating order/payment')) {
      return of([]);
    }
    return this.http.post<TourPurchaseToken[]>(`${this.baseRoute}/checkout`, {}).pipe(
      tap(() => {
        // Reset cart after successful checkout
        this.cartSubject.next({ id: 0, touristId: 0, items: [], totalPrice: 0 });
      })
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

  previewCheckout(): Observable<any> {
    return this.http.get<any>(`${this.baseRoute}/checkout-preview`).pipe(
      catchError(this.handleError)
    );
  }

  previewCheckoutWithCoupon(couponCode: string): Observable<any> {
    return this.http.post<any>(`${this.baseRoute}/checkout-preview-with-coupon`, { couponCode }).pipe(
      catchError(this.handleError)
    );
  }

  // For bundles, checkout happens via the cart flow above
}
