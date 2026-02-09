import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { Tour } from '../feature-modules/tour-authoring/authoring/model/tour.model';

@Injectable({
  providedIn: 'root'
})
export class ToursApiService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) {}

  getRecommendedTours(limit = 6): Observable<Tour[]> {
    return this.http.get<Tour[]>(`${this.apiHost}tours/recommended?limit=${limit}`);
  }
}
