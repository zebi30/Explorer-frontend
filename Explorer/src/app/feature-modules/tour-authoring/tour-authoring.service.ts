import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Tour } from './authoring/model/tour.model';
import { environment } from 'src/env/environment';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { KeyPoint } from './authoring/model/key-point.model';
import { Observable, Subject } from 'rxjs';
import { tap } from 'rxjs/operators';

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
		if (tour.coverImage) {
			payload.CoverImage = tour.coverImage;
		}
		console.log('POST payload', { tour: payload });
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

		if (tour.coverImage !== undefined) {
			payload.CoverImage = tour.coverImage;
		}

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
				payload.Duration = (tour as any).durations.map((d: any) => ({
					TravelType: normalizeType(d.travelType),
					Minutes: Number(d.minutes)
				}));
			} catch (e) {

			}
		}
		return this.http.put<Tour>(environment.apiHost + 'authoring/tours/' + tour.id, payload);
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
	updateTourDistance(tourId: number, distanceInKm: number): Observable<Tour> {
   return this.http.put<Tour>(environment.apiHost + 'authoring/tours/' + tourId + '/distance?distance=' + distanceInKm,{}).pipe(tap(t => this._tourUpdates.next(t)));
  }

  publishTour(tour: Tour): Observable<Tour> {
		return this.http.put<Tour>(
			environment.apiHost + 'authoring/tours/' + tour.id + '/publish',
			{}
		);
	}

  updateTourDurations(tourId: number, duration: { travelType: number, minutes: number }[]): Observable<Tour> {
  const url = `${environment.apiHost}authoring/tours/${tourId}/durations`;
	return this.http.put<Tour>(url, duration, { headers: { 'Content-Type': 'application/json' } })
		.pipe(tap(t => this._tourUpdates.next(t)));
}

  uploadFile(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(environment.apiHost + 'images', formData, { responseType: 'text' });
  }

  // KeyPoint Challenge methods
  createKeyPointChallenge(keyPointId: number, formData: FormData): Observable<any> {
    return this.http.post<any>(
      `${environment.apiHost}authoring/tours/key-points/${keyPointId}/challenges`,
      formData
	);
	}

  updateTourCoverImage(tourId: number, coverImageUrl: string): Observable<Tour> {
    const body = { coverImage: coverImageUrl };
    console.log('Sending to backend:', `${environment.apiHost}authoring/tours/${tourId}/cover-image`);
    console.log('Request body:', body);
    return this.http.put<Tour>(
      `${environment.apiHost}authoring/tours/${tourId}/cover-image`,
      body
    );
  }

}

