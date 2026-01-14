import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { Tour } from '../tour-authoring/authoring/model/tour.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class MarketplaceService {
  private readonly tourApi = `${environment.apiHost}tourist/tours`;

private readonly marketplaceApi = environment.apiHost + 'marketplace/tours';

  constructor(private http: HttpClient) { }

  getTours(page: number, pageSize: number): Observable<PagedResults<Tour>> {
    return this.http.get<PagedResults<Tour>>(`${this.tourApi}/available?page=${page}&pageSize=${pageSize}`);
  }

  getMarketplaceTours(page: number, pageSize: number): Observable<PagedResults<Tour>> {
    return this.http.get<PagedResults<Tour>>(`${this.marketplaceApi}?page=${page}&pageSize=${pageSize}`);
  }
  getPurchasedTours(): Observable<Tour[]> {
    return this.http.get<Tour[]>(`${environment.apiHost}tourist/purchases/tours`);
  }
}
