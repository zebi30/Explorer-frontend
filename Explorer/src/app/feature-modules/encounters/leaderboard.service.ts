// src/app/feature-modules/encounters/leaderboard.service.ts

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { LeaderboardEntry, ClubLeaderboard, PagedResult } from './model/leaderboard-entry.model';

@Injectable({
  providedIn: 'root'
})
export class LeaderboardService {
  
  private baseUrl = environment.apiHost + 'leaderboard';

  constructor(private http: HttpClient) { }

  /**
   * Get tourist leaderboard with optional time filter
   * @param page - Page number (default: 1)
   * @param pageSize - Items per page (default: 50)
   * @param filter - Time filter: 'day', 'week', 'month', or null for all time
   */
  getTouristLeaderboard(
    page: number = 1, 
    pageSize: number = 50, 
    filter?: string | null
  ): Observable<PagedResult<LeaderboardEntry>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    
    if (filter) {
      params = params.set('filter', filter);
    }

    return this.http.get<PagedResult<LeaderboardEntry>>(`${this.baseUrl}/tourists`, { params });
  }

  /**
   * Get current user's leaderboard stats
   */
  getMyStats(): Observable<LeaderboardEntry> {
    return this.http.get<LeaderboardEntry>(`${this.baseUrl}/tourists/me`);
  }

  /**
   * Get specific user's leaderboard stats
   */
  getUserStats(userId: number): Observable<LeaderboardEntry> {
    return this.http.get<LeaderboardEntry>(`${this.baseUrl}/tourists/${userId}`);
  }

  /**
   * Get club leaderboard
   */
  getClubLeaderboard(page: number = 1, pageSize: number = 50): Observable<PagedResult<ClubLeaderboard>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PagedResult<ClubLeaderboard>>(`${this.baseUrl}/clubs`, { params });
  }

  /**
   * Get specific club's leaderboard stats
   */
  getClubStats(clubId: number): Observable<ClubLeaderboard> {
    return this.http.get<ClubLeaderboard>(`${this.baseUrl}/clubs/${clubId}`);
  }

  /**
   * Get all members of a club with their stats
   */
  getClubMembers(clubId: number): Observable<LeaderboardEntry[]> {
    return this.http.get<LeaderboardEntry[]>(`${this.baseUrl}/clubs/${clubId}/members`);
  }

  /**
   * Initialize leaderboard (one-time setup)
   */
  initializeLeaderboard(): Observable<string> {
    return this.http.post<string>(`${this.baseUrl}/initialize`, {});
  }
}