import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChallengeDto } from './challenge.model';
import { environment } from '../../../../src/env/environment';

@Injectable({ providedIn: 'root' })
export class EncountersService {
  private readonly apiUrl = environment.apiHost + 'encounters/challenges';

  constructor(private http: HttpClient) {}

  getAll(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(this.apiUrl);
  }

  // Admin: get all challenges including drafts/archived
  getAllAdmin(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(`${this.apiUrl}/all`);
  }

  getById(id: number): Observable<ChallengeDto> {
    return this.http.get<ChallengeDto>(`${this.apiUrl}/${id}`);
  }

  create(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(this.apiUrl, challenge);
  }

  update(id: number, challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}`, challenge);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  createByTourist(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(`${this.apiUrl}/create-by-tourist`, challenge);
  }

  
  getPendingApproval(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(`${this.apiUrl}/pending-approval`);
  }

  
  approveChallenge(id: number): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}/approve`, {});
  }

  
  rejectChallenge(id: number): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}/reject`, {});
  }
}

