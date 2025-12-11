import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { TourService } from '../services/tour.service';

@Component({
  selector: 'xp-tour-distance-search',
  templateUrl: './tour-distance-search.component.html',
  styleUrls: ['./tour-distance-search.component.scss']
})
export class TourDistanceSearchComponent {
  searchForm = this.fb.group({
    latitude: ['', [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: ['', [Validators.required, Validators.min(-180), Validators.max(180)]],
    radiusInKm: ['', [Validators.required, Validators.min(0.1)]],
  });

  tours: Tour[] = [];
  loading = false;
  errorMessage = '';
  searchAttempted = false;

  defaultCenter: [number, number] = [45.2671, 19.8335];

  constructor(private fb: FormBuilder, private tourService: TourService) { }

  onMapClick(coords: { lat: number; lng: number }): void {
    this.searchForm.patchValue({
      latitude: coords.lat.toFixed(6),
      longitude: coords.lng.toFixed(6)
    });
  }

  search(): void {
    this.errorMessage = '';
    this.searchAttempted = true;

    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    const { latitude, longitude, radiusInKm } = this.searchForm.getRawValue();
    if (latitude === null || longitude === null || radiusInKm === null) {
      return;
    }

    this.loading = true;
    this.tourService.searchByDistance(Number(latitude), Number(longitude), Number(radiusInKm)).subscribe({
      next: (tours) => {
        this.tours = tours ?? [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.tours = [];
        this.errorMessage = 'Došlo je do greške prilikom pretrage.';
      }
    });
  }

  difficultyLabel(difficulty: Tour['difficulty']): string {
    if (difficulty === 0) return 'Easy';
    if (difficulty === 1) return 'Medium';
    if (difficulty === 2) return 'Hard';
    return 'Unknown';
  }

  descriptionPreview(tour: Tour): string {
    if (!tour.description) return 'Bez opisa';
    return tour.description.length > 140 ? `${tour.description.slice(0, 137)}...` : tour.description;
  }
}
