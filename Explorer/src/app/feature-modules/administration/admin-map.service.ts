import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { AdminMapItem } from "./model/admin-map-item.model";
import { AdminUpdateLocation } from "./model/admin-update-location.model";
import { environment } from "src/env/environment";

@Injectable({
    providedIn: 'root'
})

export class AdminMapService {
    
    constructor(private http: HttpClient) { }

    getAll(): Observable<AdminMapItem[]> {
        return this.http.get<AdminMapItem[]>(environment.apiHost + 'administration/map');
    }

    updateLocation(type: string, id: number, dto: AdminUpdateLocation): Observable<AdminMapItem> {
        return this.http.put<AdminMapItem>(`${environment.apiHost}administration/map/${encodeURIComponent(type)}/${id}`, dto);  
    } 
}