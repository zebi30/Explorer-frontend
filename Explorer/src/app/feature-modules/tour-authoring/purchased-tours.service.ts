import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { PurchasedTour } from './model/purchased-tour.model';

@Injectable({
  providedIn: 'root'
})
export class PurchasedToursService {
  private baseUrl = `${environment.apiRoot}api/tourist/purchased-tours`;

  constructor(private http: HttpClient) {}

  getPurchasedTours(): Observable<PurchasedTour[]> {
    return this.http.get<PurchasedTour[]>(this.baseUrl);
  }
}
