import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { TouristPreferencesDto, UpsertTouristPreferencesDto } from './model/tourist-preferences.model';

@Injectable({
  providedIn: 'root'
})
export class TouristPreferencesApiService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) {}

  getMyPreferences(): Observable<TouristPreferencesDto> {
    return this.http.get<TouristPreferencesDto>(`${this.apiHost}tourist/preferences/me`);
  }

  upsertMyPreferences(payload: UpsertTouristPreferencesDto): Observable<TouristPreferencesDto> {
    return this.http.put<TouristPreferencesDto>(`${this.apiHost}tourist/preferences/me`, payload);
  }
}
