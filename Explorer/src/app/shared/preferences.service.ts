import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from 'src/env/environment';
import { TouristPreferencesDto, UpsertTouristPreferencesDto } from './model/tourist-preferences.model';
import { PublishedToursService } from '../feature-modules/tour-authoring/published-tours/published-tours.service';
import { PublishedTour } from '../feature-modules/tour-authoring/model/published-tours.model';

export interface RecommendationsResponse {
  tourIds: number[];
  newTourIds: number[];
}

export interface RecommendedToursResult {
  tours: PublishedTour[];
  newTourIds: number[];
  hasError?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PreferencesService {
  private readonly apiHost = environment.apiHost;
  private readonly silentHeaders = new HttpHeaders({ 'X-Suppress-Notification': 'true' });

  constructor(
    private http: HttpClient,
    private publishedToursService: PublishedToursService
  ) {}

  private getSeenKey(): string {
    return 'xp_reco_seen_ids';
  }

  private readSeenIds(): Set<number> {
    try {
      const raw = localStorage.getItem(this.getSeenKey());
      if (!raw) {
        return new Set<number>();
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set<number>(parsed.filter((id): id is number => typeof id === 'number'));
      }
    } catch {}
    return new Set<number>();
  }

  private writeSeenIds(ids: Set<number>): void {
    try {
      localStorage.setItem(this.getSeenKey(), JSON.stringify(Array.from(ids)));
    } catch {}
  }

  getMyPreferences(): Observable<TouristPreferencesDto | null> {
    return this.http.get<TouristPreferencesDto>(`${this.apiHost}tourist/preferences/me`, { headers: this.silentHeaders }).pipe(
      catchError(error => {
        console.error('Failed to load preferences.', error);
        return of(null);
      })
    );
  }

  upsertMyPreferences(payload: UpsertTouristPreferencesDto): Observable<TouristPreferencesDto | null> {
    return this.http.put<TouristPreferencesDto>(`${this.apiHost}tourist/preferences/me`, payload, { headers: this.silentHeaders }).pipe(
      catchError(error => {
        console.error('Failed to save preferences.', error);
        return of(null);
      })
    );
  }

  getRecommendations(): Observable<RecommendationsResponse> {
    return this.http.get<RecommendationsResponse>(`${this.apiHost}recommendations`, { headers: this.silentHeaders }).pipe(
      map(response => ({
        tourIds: response?.tourIds ?? [],
        newTourIds: response?.newTourIds ?? []
      }))
    );
  }

  getRecommendedTours(): Observable<RecommendedToursResult> {
    return this.getRecommendations().pipe(
      switchMap(({ tourIds, newTourIds }) => {
        const seenIds = this.readSeenIds();
        const filteredNew = (newTourIds || []).filter(id => !seenIds.has(id));
        if (!tourIds.length) {
          return of({ tours: [], newTourIds: filteredNew });
        }
        return this.publishedToursService.getPublishedTours(true).pipe(
          map(tours => {
            const mapById = new Map(tours.map(tour => [tour.id, tour]));
            const orderedTours = tourIds
              .map(id => mapById.get(id))
              .filter((tour): tour is PublishedTour => Boolean(tour));
            return { tours: orderedTours, newTourIds: filteredNew };
          }),
          catchError(error => {
            console.error('Failed to resolve recommended tours.', error);
            return of({ tours: [], newTourIds: filteredNew, hasError: true });
          })
        );
      }),
      catchError(error => {
        console.error('Failed to load recommendations.', error);
        return of({ tours: [], newTourIds: [], hasError: true });
      })
    );
  }

  ackRecommendations(): Observable<void> {
    return this.http.put<void>(`${this.apiHost}recommendations/ack`, {}, { headers: this.silentHeaders }).pipe(
      catchError(error => {
        console.error('Failed to acknowledge recommendations.', error);
        return of(undefined);
      })
    );
  }

  markRecommendationSeen(tourId: number): Observable<void> {
    const seenIds = this.readSeenIds();
    seenIds.add(tourId);
    this.writeSeenIds(seenIds);
    return this.http.put<void>(`${this.apiHost}recommendations/seen/${tourId}`, {}, { headers: this.silentHeaders }).pipe(
      catchError(error => {
        console.error(`Failed to mark tour ${tourId} as seen.`, error);
        return of(undefined);
      })
    );
  }
}
