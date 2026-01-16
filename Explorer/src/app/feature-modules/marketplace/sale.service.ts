import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from 'src/env/environment';
import { Sale, CreateSaleDto } from './model/sale.model';

@Injectable({
  providedIn: 'root'
})
export class SaleService {
  private readonly baseUrl = `${environment.apiHost}author/sales`;
  private salesSubject = new BehaviorSubject<Sale[]>([]);
  sales$ = this.salesSubject.asObservable();

  private activeSalesSubject = new BehaviorSubject<Sale[]>([]);
  activeSales$ = this.activeSalesSubject.asObservable();

  constructor(private http: HttpClient) { }

  // Author operations
  createSale(authorId: number, dto: CreateSaleDto): Observable<Sale> {
    return this.http.post<Sale>(`${this.baseUrl}`, dto).pipe(
      tap(sale => {
        const current = this.salesSubject.value;
        this.salesSubject.next([...current, sale]);
      }),
      catchError(this.handleError)
    );
  }

  updateSale(saleId: number, dto: CreateSaleDto): Observable<Sale> {
    return this.http.put<Sale>(`${this.baseUrl}/${saleId}`, dto).pipe(
      tap(updatedSale => {
        const current = this.salesSubject.value;
        const updated = current.map(s => s.id === saleId ? updatedSale : s);
        this.salesSubject.next(updated);
      }),
      catchError(this.handleError)
    );
  }

  deleteSale(saleId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${saleId}`).pipe(
      tap(() => {
        const current = this.salesSubject.value;
        this.salesSubject.next(current.filter(s => s.id !== saleId));
      }),
      catchError(this.handleError)
    );
  }

  getByAuthor(authorId: number): Observable<Sale[]> {
    return this.http.get<Sale[]>(`${this.baseUrl}/by-author/${authorId}`).pipe(
      tap(sales => this.salesSubject.next(sales)),
      catchError(this.handleError)
    );
  }

  getMySales(): Observable<Sale[]> {
    return this.http.get<Sale[]>(`${this.baseUrl}`).pipe(
      tap(sales => this.salesSubject.next(sales)),
      catchError(this.handleError)
    );
  }

  getSale(saleId: number): Observable<Sale> {
    return this.http.get<Sale>(`${this.baseUrl}/${saleId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Tourist operations
  getActiveSales(): Observable<Sale[]> {
    return this.http.get<Sale[]>(`${environment.apiHost}sales/active`).pipe(
      tap(sales => this.activeSalesSubject.next(sales)),
      catchError(this.handleError)
    );
  }

  getDiscountForTour(tourId: number): number {
    const activeSales = this.activeSalesSubject.value;
    const sale = activeSales.find(s => s.tourIds.includes(tourId));
    return sale ? sale.discountPercent : 0;
  }

  private handleError = (error: HttpErrorResponse) => {
    console.error('Sale service error:', error);
    return throwError(() => error);
  };
}
