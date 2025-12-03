import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Equipment } from './model/equipment.model';
import { environment } from 'src/env/environment';
import { Observable } from 'rxjs';
import { PagedResults } from 'src/app/shared/model/paged-results.model';

@Injectable({
  providedIn: 'root'
})
export class AdministrationService {

  constructor(private http: HttpClient) { }

  getEquipment(): Observable<Equipment[]> {
    return this.http.get<Equipment[]>(`${environment.apiHost}administration/equipment/`);
    }

    getAuthorEquipment(): Observable<Equipment[]> {
    return this.http.get<Equipment[]>(`${environment.apiHost}authoring/tours/equipment`);
    }

  getEquipmentPaged(page: number, pageSize: number): Observable<PagedResults<Equipment>> {
      const url = `${environment.apiHost}administration/equipment/paged?page=${page}&pageSize=${pageSize}`;
      return this.http.get<PagedResults<Equipment>>(url);
    }

  deleteEquipment(id: number): Observable<Equipment> {
    return this.http.delete<Equipment>(environment.apiHost + 'administration/equipment/' + id);
  }

  addEquipment(equipment: Equipment): Observable<Equipment> {
    return this.http.post<Equipment>(environment.apiHost + 'administration/equipment', equipment);
  }

  updateEquipment(equipment: Equipment): Observable<Equipment> {
    return this.http.put<Equipment>(environment.apiHost + 'administration/equipment/' + equipment.id, equipment);
  }

}
