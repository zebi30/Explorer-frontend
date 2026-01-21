import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';

@Injectable({
  providedIn: 'root'
})
export class TourService {
  private apiUrl = `${environment.apiHost}marketplace/tours`;

  constructor(private http: HttpClient) { }

  searchByDistance(latitude: number, longitude: number, radiusInKm: number): Observable<Tour[]> {
    return this.http.get<Tour[]>(`${this.apiUrl}/search/distance`, {
      params: {
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        radiusInKm: radiusInKm.toString()
      }
    });
  }
}
