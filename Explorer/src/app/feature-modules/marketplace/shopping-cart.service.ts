import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { ShoppingCart } from './model/shopping-cart.model';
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
}
