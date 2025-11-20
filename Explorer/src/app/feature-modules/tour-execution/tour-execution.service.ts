import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/env/environment';
import { Observable } from 'rxjs';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { TouristEquipment } from './model/tourist-equipment.model';

@Injectable({ providedIn: 'root' })
export class TourExecutionService {
  constructor(private http: HttpClient) {}

  // Get tourist's owned equipment
  // GET /api/tourist/tourist-equipment?page=0&pageSize=0
  getTouristEquipment(): Observable<PagedResults<TouristEquipment>> {
    return this.http.get<PagedResults<TouristEquipment>>(
      environment.apiHost + 'tourist/tourist-equipment?page=0&pageSize=0'
    );
  }
}
