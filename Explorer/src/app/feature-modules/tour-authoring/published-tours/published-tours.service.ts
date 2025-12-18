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

  private resolveImagePath(imagePath?: string | null): string {
  if (!imagePath) {
    return 'assets/picture.jpg';
  }

  try {
    const parsed = JSON.parse(imagePath);
    if (parsed?.url) {
      return parsed.url;
    }
  } catch {
    // nije JSON string → nastavljamo
  }

  if (imagePath.startsWith('http')) {
    return imagePath;
  }

  return 'assets/picture.jpg';
}

  // GET /api/tourist/tours/published
getPublishedTours(): Observable<PublishedTour[]> {
  return this.http.get<TouristTourDto[]>(`${this.baseUrl}/published`)
    .pipe(
      map(dtos => {
        
        return dtos.map((dto, idx) => ({
          id: idx + 1,
          name: dto.name,
          description: dto.description,
          difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
          tags: dto.tags || [],
          price: dto.price,
          distance: dto.distanceInKm || 0,
          duration: (dto.duration?.length ? dto.duration.reduce((sum, d) => sum + d.minutes, 0) : 0),
          firstKeyPoint: dto.firstKeyPoint || null,
          imageUrl: this.resolveImagePath(dto.keyPoints?.[0]?.imagePath),
          authorName: 'Anonymous',
          publishedDate: new Date().toISOString()
        }));
      })
    );
}
  
}
