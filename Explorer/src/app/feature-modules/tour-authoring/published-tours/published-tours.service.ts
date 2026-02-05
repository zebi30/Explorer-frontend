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
 private resolveImagePath(imagePath?: string | null): string {
  
  if (!imagePath) {
    return 'assets/picture.jpg';
  }

  try {
    const parsed = JSON.parse(imagePath);
    if (parsed?.url) {
      return parsed.url;
    }
  } catch {}

  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  if (imagePath.startsWith('/images/')) {
    // Skloni trailing slash ako postoji
    let baseUrl = environment.apiRoot.replace('/api/', '').replace('/api', '');
    if (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    return baseUrl + imagePath;
  }

  return 'assets/picture.jpg';
}

  getPublishedTours(): Observable<PublishedTour[]> {
    return this.http.get<any>(`${this.baseUrl}/published`)
      .pipe(
        map(response => {
          // Backend može vratiti ili array ili PagedResults objekat
          const dtos = Array.isArray(response) ? response : (response.results || []);
          
          return dtos.map((dto: any) => {
            // Ako nema firstKeyPoint, uzmi prvi iz keyPoints liste
            const firstKp = dto.firstKeyPoint || (dto.keyPoints?.[0]);
            // Koristi coverImage ako postoji, inače fallback na prvu key point
          const imageToUse = dto.coverImage || firstKp?.imagePath;
          const resolvedImage = this.resolveImagePath(imageToUse);
            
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
              imageUrl: resolvedImage, // placeholder
              authorId: dto.authorId || dto.AuthorId,
              authorName: 'Anonymous', // placeholder
              publishedDate: new Date().toISOString() // placeholder
            };
          });
        })
      );
  }

  bookmarkTour(tourId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${tourId}/bookmark`,{});
  }

  removeBookmark(tourId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${tourId}/bookmark`);
  }
  
  getSavedTours(): Observable<PublishedTour[]> {
    return this.http.get<any>(`${this.baseUrl}/saved`)
      .pipe(
        map(response => {
          const dtos = Array.isArray(response) ? response : (response.results || []);
          
          return dtos.map((dto: any) => {
            const firstKp = dto.firstKeyPoint || (dto.keyPoints?.[0]);
            
            return {
              id: dto.id,
              name: dto.name || 'Unknown Tour',
              description: dto.description || '',
              difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
              tags: dto.tags || [],
              price: dto.price || 0,
              distance: dto.distanceInKm || 0,
              duration: (dto.duration?.length ? dto.duration.reduce((sum: number, d: any) => sum + d.minutes, 0) : 0),
              firstKeyPoint: firstKp || null,
              imageUrl: '', 
              authorId: dto.authorId || dto.AuthorId,
              authorName: 'Anonymous',
              publishedDate: new Date().toISOString()
            };
          });
        })
      );
  }

getPublicTours(): Observable<any[]> {
  return this.http.get<any[]>(environment.apiHost + 'authoring/tours/public');
}

getPublicPublishedTours(): Observable<PublishedTour[]> {
  return this.http.get<any>(environment.apiHost + 'authoring/tours/public')
    .pipe(
      map(response => {
        const dtos = Array.isArray(response) ? response : (response?.results || []);

        return dtos.map((dto: any) => {
          const firstKp = dto.firstKeyPoint || (dto.keyPoints?.[0]);

          
          const imageToUse = dto.coverImage || firstKp?.imagePath;
          const resolvedImage = this.resolveImagePath(imageToUse);

          return {
            id: dto.id,
            name: dto.name || 'Unknown Tour',
            description: dto.description || '',
            difficulty: ['Easy', 'Moderate', 'Challenging'][dto.difficulty] || 'Unknown',
            tags: dto.tags || [],
            price: dto.price || 0,
            distance: dto.distanceInKm || 0,
            duration: (dto.duration?.length ? dto.duration.reduce((sum: number, d: any) => sum + d.minutes, 0) : 0),
            firstKeyPoint: firstKp || null,
            imageUrl: resolvedImage,
            authorName: 'Anonymous',
            publishedDate: new Date().toISOString()
          };
        });
      })
    );
}
}
