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
  return this.http.get<any>(`${this.baseUrl}/published`)
    .pipe(
      map(response => {
        // Backend može vratiti ili array ili PagedResults objekat
        const dtos = Array.isArray(response) ? response : (response.results || []);
        
        return dtos.map((dto: any) => {
          // Ako nema firstKeyPoint, uzmi prvi iz keyPoints liste
          const firstKp = dto.firstKeyPoint || (dto.keyPoints?.[0]);
          
          return {
            id: dto.id,
            name: dto.name || 'Unknown Tour',
            description: dto.description || '',
            difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
            tags: dto.tags || [],
            price: dto.price || 0,
            originalPrice: dto.originalPrice ?? dto.price ?? 0,
            discountedPrice: dto.discountedPrice ?? null,
            discountPercent: dto.discountPercent ?? null,
            isOnSale: dto.isOnSale ?? false,
            saleStartDate: dto.saleStartDate ?? null,
            saleEndDate: dto.saleEndDate ?? null,
            distance: dto.distanceInKm || 0,
            duration: (dto.duration?.length ? dto.duration.reduce((sum: number, d: any) => sum + d.minutes, 0) : 0),
            firstKeyPoint: firstKp || null,
            imageUrl: '', // placeholder
            authorName: dto.authorId != null ? `UserId ${dto.authorId}` : 'UserId', // placeholder
            publishedDate: new Date().toISOString() // placeholder
          };
        });
      })
    );
}
  
}
