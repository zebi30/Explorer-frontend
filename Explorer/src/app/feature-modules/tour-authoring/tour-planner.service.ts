import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { TourPlannerItem } from './model/tour-planner.model';

@Injectable({
  providedIn: 'root'
})
export class TourPlannerService {
  private baseUrl = `${environment.apiRoot}api/tour-planner`;

  constructor(private http: HttpClient) {}

  getAllForUser(): Observable<TourPlannerItem[]> {
    return this.http.get<TourPlannerItem[]>(this.baseUrl);
  }
}
