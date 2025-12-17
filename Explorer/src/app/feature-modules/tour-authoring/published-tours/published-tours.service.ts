import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PublishedTour } from '../model/published-tours.model';
import { environment } from 'src/env/environment';
import { map } from 'rxjs/operators';
import { TouristTourDto } from '../model/tourist-tour.dto';

@Injectable({
  providedIn: 'root'
})
export class PublishedToursService {

private baseUrl = `${environment.apiRoot}api/tourist/tours`;

  constructor(private http: HttpClient) { }

  // GET /api/tourist/tours/published


getPublishedTours(): Observable<PublishedTour[]> {
  return this.http.get<TouristTourDto[]>(`${this.baseUrl}/published`)
    .pipe(
      map(dtos => dtos.map((dto, idx) => ({
        id: idx + 1,
        name: dto.name,
        description: dto.description,
        difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
        tags: dto.tags || [],
        price: dto.price,
        distance: dto.distanceInKm || 0,
        duration: (dto.duration?.length ? dto.duration.reduce((sum, d) => sum + d.minutes, 0) : 0),
        firstKeyPoint: dto.firstKeyPoint || null,
        imageUrl: '', // placeholder
        authorName: 'Anonymous', // placeholder
        publishedDate: new Date().toISOString() // placeholder
      })))
    );
}
  
}
