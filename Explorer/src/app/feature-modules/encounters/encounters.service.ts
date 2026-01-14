import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChallengeDto } from './challenge.model';
import { environment } from '../../../../src/env/environment';
import { TouristXpProfile } from './model/tourist-xp-profile.model';
import { EncounterCompletion } from './model/encounter-completion.model';
import {
  EncounterCompletionRequest,
  EncounterCompletionResponse,
  ActiveChallengesResponse,
} from './model/encounter-responses.model';

@Injectable({ providedIn: 'root' })
export class EncountersService {
  private readonly apiUrl = environment.apiHost + 'encounters/challenges';
  private readonly touristApiUrl = environment.apiHost + 'tourist/encounters';

  constructor(private http: HttpClient) {}

  // ====== Admin Challenge Management ======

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

  
  // ====== Tourist XP Profile ======

  getTouristProfile(): Observable<TouristXpProfile> {
    return this.http.get<TouristXpProfile>(`${this.touristApiUrl}/profile`);
  }

  // ====== Tourist Encounter Management ======

  getActiveChallenges(): Observable<ActiveChallengesResponse> {
    return this.http.get<ActiveChallengesResponse>(
      `${this.touristApiUrl}/active`
    );
  }

  completeEncounter(
    request: EncounterCompletionRequest
  ): Observable<EncounterCompletionResponse> {
    return this.http.post<EncounterCompletionResponse>(
      `${this.touristApiUrl}/complete`,
      request
    );
  }

  getCompletedEncounters(): Observable<EncounterCompletion[]> {
    return this.http.get<EncounterCompletion[]>(
      `${this.touristApiUrl}/completed`
    );
  }

  // ====== Tourist Challenge Creation ======

  createByTourist(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(
      `${this.apiUrl}/create-by-tourist`,
      challenge
    );
  }

  // ====== Admin Approval Management ======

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

