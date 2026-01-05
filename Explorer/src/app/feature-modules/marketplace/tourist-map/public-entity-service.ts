import { Facility } from "../../administration/model/facility.model";
import { KeyPoint } from "../../tour-authoring/authoring/model/key-point.model";
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';

export interface PublicEntityDto {
    facilities: Facility[];
    keyPoints: KeyPoint[];
}

export type EntityType = '' | 'Facility' | 'KeyPoint' | 'Challenge';

export interface PublicEntitySearchParams {
    minLon: number;
    minLat: number;
    maxLon: number;
    maxLat: number;
    query?: string;
    entityType?: EntityType | string;
    facilityType?: number;
}

@Injectable({
  providedIn: 'root'
})
export class PublicEntityService {
    constructor(private http: HttpClient) {}

    search(params: PublicEntitySearchParams): Observable<PublicEntityDto> {
    let httpParams = new HttpParams()
      .set('minLon', params.minLon)
      .set('minLat', params.minLat)
      .set('maxLon', params.maxLon)
      .set('maxLat', params.maxLat);

    if (params.query) {
      httpParams = httpParams.set('query', params.query);
    }
    if (params.entityType !== undefined && params.entityType !== '') {
      httpParams = httpParams.set('entityType', String(params.entityType));
    }
    if (params.facilityType !== undefined) {
      httpParams = httpParams.set('facilityType', String(params.facilityType));
    }

    return this.http.get<PublicEntityDto>(
      `${environment.apiHost}tourist/public-entities/search`,
      { params: httpParams }
    );
  }
}