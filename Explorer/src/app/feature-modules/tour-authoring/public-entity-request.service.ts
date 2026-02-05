import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { PublicEntityRequest, CreatePublicEntityRequest } from './model/public-entity-request.model';

@Injectable({
  providedIn: 'root'
})
export class PublicEntityRequestService {

  constructor(private http: HttpClient) { }

  createRequest(request: CreatePublicEntityRequest): Observable<PublicEntityRequest> {
    return this.http.post<PublicEntityRequest>(
      environment.apiHost + 'authoring/public-entity-requests',
      request
    );
  }

  getMyRequests(): Observable<PublicEntityRequest[]> {
    return this.http.get<PublicEntityRequest[]>(
      environment.apiHost + 'authoring/public-entity-requests/my-requests'
    );
  }

  getRequestById(id: number): Observable<PublicEntityRequest> {
    return this.http.get<PublicEntityRequest>(
      environment.apiHost + `admin/public-requests/${id}`
    );
  }

  getPagedRequests(page: number, pageSize: number): Observable<PagedResults<PublicEntityRequest>> {
    return this.http.get<PagedResults<PublicEntityRequest>>(
      environment.apiHost + `authoring/public-entity-requests/paged?page=${page}&pageSize=${pageSize}`
    );
  }

  getPendingRequests(): Observable<PublicEntityRequest[]> {
    return this.http.get<PublicEntityRequest[]>(
      environment.apiHost + 'admin/public-requests/pending'
    );
  }

  approveRequest(id: number): Observable<PublicEntityRequest> {
    return this.http.post<PublicEntityRequest>(
      environment.apiHost + `admin/public-requests/${id}/approve`,
      {}
    );
  }

  rejectRequest(id: number, comment: string): Observable<PublicEntityRequest> {
    return this.http.post<PublicEntityRequest>(
      environment.apiHost + `admin/public-requests/${id}/reject`,
      { comment }
    );
  }

  getApprovedKeyPoints(): Observable<any[]> {
    return this.http.get<any[]>(
      environment.apiHost + 'authoring/public-key-points'
    );
  }

  getAllPublicKeyPoints(): Observable<any[]> {
    return this.http.get<any[]>(
      environment.apiHost + 'authoring/public-key-points/all'
    );
  }

  getApprovedFacilities(): Observable<any[]> {
    return this.http.get<any[]>(
      environment.apiHost + 'authoring/public-facilities'
    );
  }
}
