import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { TourPlannerItem } from './model/tour-planner.model';
import { KeyPoint } from './authoring/model/key-point.model';
import { CheckpointPlan } from './model/checkpoint-plan.model';

@Injectable({
  providedIn: 'root'
})
export class TourPlannerService {
  private baseUrl = `${environment.apiRoot}api/tour-planner`;

  constructor(private http: HttpClient) {}

  getAllForUser(): Observable<TourPlannerItem[]> {
    return this.http.get<TourPlannerItem[]>(this.baseUrl);
  }

  create(tourId: number, startDate: Date, endDate: Date): Observable<TourPlannerItem> {
    return this.http.post<TourPlannerItem>(this.baseUrl, {
      tourId: tourId,
      startDate: startDate,
      endDate: endDate
    });
  }

  update(id: number, startDate: Date, endDate: Date): Observable<TourPlannerItem> {
    return this.http.put<TourPlannerItem>(`${this.baseUrl}/${id}`, {
      startDate: startDate,
      endDate: endDate
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getTourKeyPoints(tourId: number): Observable<KeyPoint[]> {
    return this.http.get<KeyPoint[]>(`${environment.apiRoot}api/tourist/tours/${tourId}/key-points`);
  }

  getAllCheckpointPlansForPlannerTour(plannerId: number): Observable<CheckpointPlan[]> {
    return this.http.get<CheckpointPlan[]>(`${this.baseUrl}/${plannerId}/checkpoint-plans`);
  }

  createCheckpointPlan(plannerId: number, keyPointId: number | null, plannedAt: Date): Observable<CheckpointPlan> {
    return this.http.post<CheckpointPlan>(`${this.baseUrl}/${plannerId}/checkpoint-plans`, {
      plannerItemId: plannerId,
      keyPointId: keyPointId,
      plannedAt: plannedAt
    });
  }

  updateCheckpointPlan(checkpointPlanId: number, plannedAt: Date): Observable<CheckpointPlan> {
    return this.http.put<CheckpointPlan>(`${this.baseUrl}/checkpoint-plans/${checkpointPlanId}`, {
      plannedAt: plannedAt
    });
  }

  deleteCheckpointPlan(checkpointPlanId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/checkpoint-plans/${checkpointPlanId}`);
  }
}