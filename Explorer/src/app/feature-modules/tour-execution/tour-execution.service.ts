import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/env/environment';
import { Observable } from 'rxjs';
import { Equipment } from '../administration/model/equipment.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { TouristEquipment } from './model/tourist-equipment.model';

@Injectable({ providedIn: 'root' })
export class TourExecutionService {
  constructor(private http: HttpClient) {}

  // Get catalog - all available equipment to choose from
  // GET /api/tourist/equipment/catalog?page=0&pageSize=0
  getAllEquipment(): Observable<PagedResults<Equipment>> {
    return this.http.get<PagedResults<Equipment>>(
      environment.apiHost + 'tourist/equipment/catalog?page=0&pageSize=0'
    );
  }

  // Get tourist's owned equipment
  // GET /api/tourist/tourist-equipment?page=0&pageSize=0
  getTouristEquipment(): Observable<PagedResults<TouristEquipment>> {
    return this.http.get<PagedResults<TouristEquipment>>(
      environment.apiHost + 'tourist/tourist-equipment?page=0&pageSize=0'
    );
  }

  // Add equipment to logged-in tourist's list (touristId from JWT)
  // POST /api/tourist/tourist-equipment with body: { "equipmentId": 1 }
  addEquipment(equipmentId: number): Observable<TouristEquipment> {
    return this.http.post<TouristEquipment>(
      environment.apiHost + 'tourist/tourist-equipment',
      { equipmentId: equipmentId }
    );
  }

  // Remove equipment from logged-in tourist's list
  // DELETE /api/tourist/tourist-equipment/{equipmentId}
  removeEquipment(equipmentId: number): Observable<void> {
    return this.http.delete<void>(
      environment.apiHost + `tourist/tourist-equipment/${equipmentId}`
    );
  }
}
