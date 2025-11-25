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

    addMonument(monument: any): Observable<AdminMapItem> {
        const payload = {
            Name: monument.Name,
            Description: monument.Description,
            YearOfOrigin: monument.YearOfOrigin,
            Status: monument.Status || 'active',
            LocationLatitude: monument.LocationLatitude,
            LocationLongitude: monument.LocationLongitude
        };
        return this.http.post<AdminMapItem>(`${environment.apiHost}administration/monuments`, payload);
    }

    addFacility(facility: any): Observable<AdminMapItem> {
        const payload = {
            Name: facility.Name,
            Comment: facility.Comment,
            Type: facility.Type,
            Latitude: facility.Latitude,
            Longitude: facility.Longitude
        };
        return this.http.post<AdminMapItem>(`${environment.apiHost}administration/facility`, payload);
    }
}