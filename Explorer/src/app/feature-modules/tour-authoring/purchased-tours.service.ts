import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { PurchasedTour } from './model/purchased-tour.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';

@Injectable({
  providedIn: 'root'
})
export class PurchasedToursService {
  private baseUrl = `${environment.apiRoot}api/tourist/purchased-tours`;

  constructor(private http: HttpClient) {}

  getPurchasedTours(page: number, pageSize: number): Observable<PagedResults<PurchasedTour>> {
    return this.http.get<PagedResults<PurchasedTour>>(`${this.baseUrl}/paged?page=${page}&pageSize=${pageSize}`);
  }
}
