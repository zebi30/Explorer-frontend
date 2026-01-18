import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';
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

  getCurrentCart(): ShoppingCart | null {
    return this.cartSubject.getValue();
  }

  private ensureTouristAccess(feature: string): boolean {
    const accessToken = this.tokenStorage.getAccessToken();
    const user = this.authService.user$.getValue();
    if (!accessToken) {
      this.notifier.notifyError(
        feature,
        'You are not logged in or session expired.',
        'Login and retry.',
        'Login'
      );
      return false;
    }
    const helper = new JwtHelperService();
    if (helper.isTokenExpired(accessToken)) {
      this.tokenStorage.clear();
      this.authService.user$.next({ username: '', id: 0, role: '' });
      this.notifier.notifyError(
        feature,
        'You are not logged in or session expired.',
        'Login and retry.',
        'Login'
      );
      return false;
    }
    if (user.role !== 'tourist' || user.id <= 0) {
      this.notifier.notifyError(
        feature,
        "You don't have permission for this.",
        'Switch to a tourist account.',
        'Back'
      );
      return false;
    }
    return true;
  }
}
