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
  return this.http.get<any[]>(`${this.baseUrl}/published`)
    .pipe(
      map(dtos => {
        console.log(' Backend response (published tours):', dtos);
        console.log(' Number of tours:', dtos.length);
        
        if (dtos.length > 0) {
          console.log(' First tour structure:', dtos[0]);
          console.log(' First tour keys:', Object.keys(dtos[0]));
        }
        
        return dtos.map((dto, index) => {
          // Ako nema firstKeyPoint, uzmi prvi iz keyPoints liste
          const firstKp = dto.firstKeyPoint || (dto.keyPoints?.[0]);
          
          return {
            id: dto.id ?? dto.tourId ?? dto.Id ?? index + 1,
            name: dto.name || 'Unknown Tour',
            description: dto.description || '',
            difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
            tags: dto.tags || [],
            price: dto.price || 0,
            distance: dto.distanceInKm || 0,
            duration: (dto.duration?.length ? dto.duration.reduce((sum: number, d: any) => sum + d.minutes, 0) : 0),
            firstKeyPoint: firstKp || null,
            imageUrl: '', // placeholder
            authorName: 'Anonymous', // placeholder
            publishedDate: new Date().toISOString() // placeholder
          };
        });
      })
    );
}
  
}
