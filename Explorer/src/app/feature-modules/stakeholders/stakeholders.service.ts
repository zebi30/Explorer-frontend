import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { environment } from 'src/env/environment';
import { Club } from './model/club.model';

@Injectable({
  providedIn: 'root'
})
export class StakeholdersService {

  constructor(private http: HttpClient) { }

 getClubs(): Observable<Club[]> {
  return this.http.get<Club[]>(environment.apiHost + 'community/clubs');
}

  deleteClub(id: number): Observable<Club> {
    return this.http.delete<Club>(environment.apiHost + 'community/clubs/' + id);
  }

  addClub(club: Club): Observable<Club> {
    return this.http.post<Club>(environment.apiHost + 'community/clubs', club);
  }

  updateClub(club: Club): Observable<Club> {
    return this.http.put<Club>(environment.apiHost + 'community/clubs/' + club.id, club);
  }
}