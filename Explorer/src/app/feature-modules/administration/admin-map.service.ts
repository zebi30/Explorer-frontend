import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { AdminMapItem } from "./model/admin-map-item.model";
import { AdminUpdateLocation } from "./model/admin-update-location.model";
import { environment } from "src/env/environment";
import { map } from "rxjs/operators";

@Injectable({
    providedIn: 'root'
})

export class AdminMapService {
    
    constructor(private http: HttpClient) { }

    getAll(): Observable<AdminMapItem[]> {
        return this.http.get<AdminMapItem[]>(environment.apiHost + 'administration/map').pipe(
        map(items => items.map(item => ({
            ...item,
            numericId: this.extractNumericId(item.id)
        })))
    );
    }

    updateLocation(type: string, id: string, dto: AdminUpdateLocation): Observable<AdminMapItem> {
        const numericId = this.extractNumericId(id);
        return this.http.put<AdminMapItem>(
            `${environment.apiHost}administration/map/${encodeURIComponent(type)}/${numericId}`, 
            dto
        ); 
    } 

    private extractNumericId(id: string): number {
        const match = id.match(/-?(\d+)$/);
        if(!match){
            const parsed = parseInt(id, 10);
            if(isNaN(parsed)){
                throw new Error(`Invalid ID format: ${id}`);
            }
            
            return parsed;
        }
        return parseInt(match[0], 10);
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