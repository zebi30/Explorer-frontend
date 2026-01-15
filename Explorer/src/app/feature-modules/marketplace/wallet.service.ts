import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from 'src/env/environment';
import { Wallet } from 'src/app/shared/model/wallet.model';

@Injectable({
  providedIn: 'root'
})
export class WalletService {
  private baseRoute = environment.apiHost + 'wallet';

  constructor(private http: HttpClient) {}

  getWallet(): Observable<Wallet> {
    return this.http.get<Wallet>(this.baseRoute).pipe(
      catchError(this.handleError)
    );
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Wallet API error:', error);
    return throwError(() => error);
  };
}
