import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Facility } from './model/facility.model';
import { environment } from 'src/env/environment';
import { Observable } from 'rxjs';
import { PagedResults } from 'src/app/shared/model/paged-results.model';

@Injectable({
  providedIn: 'root'
})

export class FacilityService {

  constructor(private http: HttpClient) { }

  getFacility(): Observable<PagedResults<Facility>> {
    return this.http.get<PagedResults<Facility>>(environment.apiHost + 'administration/facility')
  }

  getAllFacilities(): Observable<PagedResults<Facility>> {
    return this.http.get<PagedResults<Facility>>(environment.apiHost + 'administration/facility');
  }

  deleteFacility(id: number): Observable<Facility> {
    return this.http.delete<Facility>(environment.apiHost + 'administration/facility/' + id);
  }

  addFacility(Facility: Facility): Observable<Facility> {
    return this.http.post<Facility>(environment.apiHost + 'administration/facility', Facility);
  }

  updateFacility(Facility: Facility): Observable<Facility> {
    return this.http.put<Facility>(environment.apiHost + 'administration/facility/' + Facility.id, Facility);
  }

}
