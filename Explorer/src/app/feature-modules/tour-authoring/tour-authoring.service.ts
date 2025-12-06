import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Tour } from './authoring/model/tour.model';
import { environment } from 'src/env/environment';
import { Observable, Subject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { KeyPoint } from './authoring/model/key-point.model';

@Injectable({
	providedIn: 'root'
})
export class TourAuthoringService {

	constructor(private http: HttpClient) { }

	private _tourUpdates = new Subject<Tour>();
	public tourUpdates$ = this._tourUpdates.asObservable();

	getTours(): Observable<Tour[]> {
  return this.http.get<Tour[]>(`${environment.apiHost}authoring/tours/`);
	}

	getToursPaged(page: number, pageSize: number): Observable<PagedResults<Tour>> {
		const url = `${environment.apiHost}authoring/tours?page=${page}&pageSize=${pageSize}`;
		return this.http.get<PagedResults<Tour>>(url);
	}

	getTour(id: number): Observable<Tour> {
		return this.http.get<Tour>(environment.apiHost + 'authoring/tours/' + id);
	}

	deleteTour(id: number): Observable<Tour> {
		return this.http.delete<Tour>(environment.apiHost + 'authoring/tours/' + id);
	}

	addTour(tour: Tour): Observable<Tour> {
		const payload: any = {
			Name: tour.name,
			Description: tour.description,
			Difficulty: tour.difficulty,
			Status: tour.status,
			Tags: tour.tags,
			Price: tour.price
		};
		return this.http.post<Tour>(environment.apiHost + 'authoring/tours', payload);
	}

	updateTour(tour: Tour): Observable<Tour> {
		const payload: any = {
			Id: tour.id,
			Name: tour.name,
			Description: tour.description,
			Difficulty: tour.difficulty,
			Status: tour.status,
			Tags: tour.tags,
			Price: tour.price
		};

		if ((tour as any).distanceInKm !== undefined) {
			payload.DistanceInKm = (tour as any).distanceInKm;
		}


		if ((tour as any).durations !== undefined) {
			const normalizeType = (t: any): number => {
				if (typeof t === 'number' && !isNaN(t)) return Number(t);
				const s = String(t).toUpperCase();
				if (s === 'WALK' || s === '0') return 0;
				if (s === 'BIKE' || s === '1') return 1;
				if (s === 'CAR' || s === '2') return 2;
				return 0;
			};
			try {
<<<<<<< HEAD
				payload.Duration = (tour as any).durations.map((d: any) => ({
=======
				payload.Durations = (tour as any).durations.map((d: any) => ({
>>>>>>> 6739033 (Frontend changes needed for duration calculation implemented)
					TravelType: normalizeType(d.travelType ?? d.mode ?? d.type),
					Minutes: Number(d.minutes ?? d.duration ?? 0)
				}));
			} catch (e) {

			}
		}
		return this.http.put<Tour>(environment.apiHost + 'authoring/tours/' + tour.id, payload)
			.pipe(tap(t => this._tourUpdates.next(t)));
	}
	addEquipmentToTour(tourId: number, equipmentId: number): Observable<any> {
		return this.http.put<any>(`${environment.apiHost}authoring/tours/${tourId}/add-equipment/${equipmentId}`, {});
	}
	removeEquipmentFromTour(tourId: number, equipmentId: number): Observable<any> {
		return this.http.put<any>(`${environment.apiHost}authoring/tours/${tourId}/remove-equipment/${equipmentId}`, {});
	}
	archive(tourId: number): Observable<Tour> {
		return this.http.put<Tour>(
		`${environment.apiHost}authoring/tours/${tourId}/archive`,
		{}
		);
	}
  	activate(tourId: number): Observable<Tour> {
		return this.http.put<Tour>(
		`${environment.apiHost}authoring/tours/${tourId}/activate`,
		{}
    	);
  	}
	addKeyPoint(tourId: number, keyPoint: KeyPoint): Observable<Tour> {
	    return this.http.post<Tour>(
	        environment.apiHost + 'authoring/tours/' + tourId + '/key-points',
	        keyPoint
	    ).pipe(tap(t => this._tourUpdates.next(t)));
	}
	updateTourDistance(tourId: number, distance: number): Observable<Tour> {
		return this.http.put<Tour>(
			environment.apiHost + 'authoring/tours/' + tourId + '/distance?distance=' + distance,
			{}
		).pipe(tap(t => this._tourUpdates.next(t)));
  }
  updateTourDurations(tourId: number, durations: { travelType: number, minutes: number }[]): Observable<Tour> {
  const url = `${environment.apiHost}authoring/tours/${tourId}/durations`;
	return this.http.put<Tour>(url, durations, { headers: { 'Content-Type': 'application/json' } })
		.pipe(tap(t => this._tourUpdates.next(t)));
}



}

