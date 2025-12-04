import { Component, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { TourSearchByDistanceRequest, TourSummary } from '../model/tour-search.model';
import { TourExecutionService } from '../tour-execution.service';
import { TourDifficulty } from '../../tour-authoring/authoring/model/tour.model';

@Component({
  selector: 'xp-tour-search-by-distance',
  templateUrl: './tour-search-by-distance.component.html',
  styleUrls: ['./tour-search-by-distance.component.css'],
})
export class TourSearchByDistanceComponent implements OnDestroy {
  searchForm: FormGroup;
  results: TourSummary[] = [];
  loading = false;
  error = '';
  hasSearched = false;
  selectedAddress = '';
  mapCenter: [number, number] = [45.2396, 19.8227];
  mapZoom = 12;

  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private tourExecutionService: TourExecutionService) {
    this.searchForm = this.fb.group({
      latitude: [null, Validators.required],
      longitude: [null, Validators.required],
      distance: [null, [Validators.required, Validators.min(0.1), Validators.max(500)]],
    });
  }

  get latitude(): number | null {
    return this.searchForm.value.latitude;
  }

  get longitude(): number | null {
    return this.searchForm.value.longitude;
  }

  get distanceControl() {
    return this.searchForm.get('distance');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onMapClicked(coords: { lat: number; lng: number }): void {
    this.searchForm.patchValue({
      latitude: coords.lat,
      longitude: coords.lng,
    });
  }

  onAddressFound(address: string): void {
    this.selectedAddress = address;
  }

  onSearch(): void {
    this.hasSearched = true;
    this.error = '';

    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const payload: TourSearchByDistanceRequest = {
      latitude: this.searchForm.value.latitude,
      longitude: this.searchForm.value.longitude,
      distance: this.searchForm.value.distance,
    };

    this.tourExecutionService
      .searchToursByDistance(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tours) => {
          this.results = tours || [];
          this.loading = false;
        },
        error: () => {
          this.error = 'Unable to search tours right now. Please try again.';
          this.loading = false;
        },
      });
  }

  formatDifficulty(difficulty?: number | string): string {
    if (difficulty === null || difficulty === undefined) {
      return 'N/A';
    }

    if (typeof difficulty === 'string') {
      return difficulty;
    }

    return (TourDifficulty as any)[difficulty] ?? String(difficulty);
  }
}
