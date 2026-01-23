import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  SocialEncounterDto,
  ActivateSocialEncounterRequest,
  ActivateSocialEncounterResponse,
  SocialEncounterHeartbeatRequest,
  SocialEncounterHeartbeatResponse,
  DeactivateSocialEncounterResponse,
  TouristXpProfileDto,
  ActiveChallengesResponse
} from './social-encounter.model';
import { environment } from 'src/env/environment';

@Injectable({ providedIn: 'root' })
export class SocialEncounterService {
  private readonly touristUrl = environment.apiHost + 'tourist/social-encounters';
  private readonly adminUrl = environment.apiHost + 'administrator/social-encounters';
  private readonly profileUrl = environment.apiHost + 'tourist/encounters';

  constructor(private http: HttpClient) {}

  // Admin endpoints
  createSocialEncounter(dto: SocialEncounterDto): Observable<SocialEncounterDto> {
    return this.http.post<SocialEncounterDto>(this.adminUrl, dto);
  }

  updateSocialEncounter(id: number, dto: SocialEncounterDto): Observable<SocialEncounterDto> {
    return this.http.put<SocialEncounterDto>(`${this.adminUrl}/${id}`, dto);
  }

  getSocialEncounter(id: number): Observable<SocialEncounterDto> {
    return this.http.get<SocialEncounterDto>(`${this.adminUrl}/${id}`);
  }

  getSocialEncounterByChallengeId(challengeId: number): Observable<SocialEncounterDto> {
    return this.http.get<SocialEncounterDto>(`${this.adminUrl}/challenge/${challengeId}`);
  }

  getSocialEncounterByChallengeIdPublic(challengeId: number): Observable<SocialEncounterDto> {
    // Koristi TOURIST endpoint
    return this.http.get<SocialEncounterDto>(`${this.touristUrl}/challenge/${challengeId}`);
  }

  deleteSocialEncounter(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/${id}`);
  }

  // Tourist endpoints
  activateSocialEncounter(
    challengeId: number,
    request: ActivateSocialEncounterRequest
  ): Observable<ActivateSocialEncounterResponse> {
    return this.http.post<ActivateSocialEncounterResponse>(
      `${this.touristUrl}/${challengeId}/activate`,
      request
    );
  }

  sendHeartbeat(
    challengeId: number,
    request: SocialEncounterHeartbeatRequest
  ): Observable<SocialEncounterHeartbeatResponse> {
    return this.http.post<SocialEncounterHeartbeatResponse>(
      `${this.touristUrl}/${challengeId}/heartbeat`,
      request
    );
  }

  deactivateSocialEncounter(challengeId: number): Observable<DeactivateSocialEncounterResponse> {
    return this.http.post<DeactivateSocialEncounterResponse>(
      `${this.touristUrl}/${challengeId}/deactivate`,
      {}
    );
  }

  // Profile
  getProfile(): Observable<TouristXpProfileDto> {
    return this.http.get<TouristXpProfileDto>(`${this.profileUrl}/profile`);
  }

  getActiveChallenges(): Observable<ActiveChallengesResponse> {
    return this.http.get<ActiveChallengesResponse>(`${this.profileUrl}/active`);
  }
}