import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from 'src/env/environment';
import { WalletTopUp } from './model/wallet-top-up.model';
import { Wallet } from 'src/app/shared/model/wallet.model';

@Injectable({
  providedIn: 'root'
})
export class AdminWalletService {
  private baseRoute = environment.apiHost + 'admin/wallet';

  constructor(private http: HttpClient) {}

  topUpWallet(payload: WalletTopUp): Observable<Wallet> {
    return this.http.post<Wallet>(`${this.baseRoute}/top-up`, payload).pipe(
      catchError(this.handleError)
    );
  }

  getWalletByTouristId(touristId: number): Observable<Wallet> {
    return this.http.get<Wallet>(`${this.baseRoute}/${touristId}`).pipe(
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Admin wallet API error:', error);
    return throwError(() => error);
  };
}
