import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { Facility } from '../administration/model/facility.model';

@Injectable({
  providedIn: 'root'
})
export class AuthorFacilityService {

  constructor(private http: HttpClient) { }

  // Get all author's facilities (both private and public)
  getFacilities(): Observable<Facility[]> {
    return this.http.get<Facility[]>(`${environment.apiHost}author/facilities`);
  }

  // Get only public facilities
  getPublicFacilities(): Observable<Facility[]> {
    return this.http.get<Facility[]>(`${environment.apiHost}author/facilities/public`);
  }

  // Get single facility by ID
  getFacility(id: number): Observable<Facility> {
    return this.http.get<Facility>(`${environment.apiHost}author/facilities/${id}`);
  }

  // Create new private facility
  addFacility(facility: Facility): Observable<Facility> {
    return this.http.post<Facility>(`${environment.apiHost}author/facilities`, facility);
  }

  // Update facility
  updateFacility(facility: Facility): Observable<Facility> {
    return this.http.put<Facility>(`${environment.apiHost}author/facilities/${facility.id}`, facility);
  }

  // Delete facility
  deleteFacility(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiHost}author/facilities/${id}`);
  }
}
