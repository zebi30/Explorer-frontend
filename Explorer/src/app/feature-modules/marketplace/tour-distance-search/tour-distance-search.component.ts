import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subject, of } from 'rxjs';
import { catchError, finalize, switchMap, takeUntil } from 'rxjs/operators';
import * as L from 'leaflet';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { TourService } from '../services/tour.service';

@Component({
  selector: 'xp-tour-distance-search',
  templateUrl: './tour-distance-search.component.html',
  styleUrls: ['./tour-distance-search.component.scss']
})
export class TourDistanceSearchComponent implements OnInit, OnDestroy {
  searchForm = this.fb.group({
    latitude: ['', [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: ['', [Validators.required, Validators.min(-180), Validators.max(180)]],
    radiusInKm: [5, [Validators.required, Validators.min(0.1)]],
  });

  tours: Tour[] = [];
  loading = false;
  errorMessage = '';
  searchAttempted = false;
  centerSelected = false;

  defaultCenter: [number, number] = [45.2671, 19.8335];

  selectedTourKey: number | null = null;
  activeCardKey: number | null = null;

  private map?: L.Map;
  private centerCoords?: L.LatLng;
  private searchCircle?: L.Circle;
  private tourMarkers = new Map<number, L.Marker>();
  private pendingSearch?: { lat: number; lng: number; radius: number };
  private destroy$ = new Subject<void>();
  private searchTrigger$ = new Subject<void>();

  constructor(private fb: FormBuilder, private tourService: TourService) { }

  ngOnInit(): void {
    this.searchTrigger$
      .pipe(
        switchMap(() => {
          const params = this.pendingSearch;
          if (!params) {
            return of([] as Tour[]);
          }
          this.loading = true;
          return this.tourService.searchByDistance(params.lat, params.lng, params.radius).pipe(
            catchError(() => {
              this.errorMessage = 'Doslo je do greske prilikom pretrage.';
              return of([] as Tour[]);
            }),
            finalize(() => {
              this.loading = false;
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((tours) => {
        this.tours = tours ?? [];
        this.searchAttempted = true;
        this.renderTourMarkers();
        this.startRadarPulse();
      });

    this.searchForm.get('radiusInKm')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.updateSearchCircle());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onMapReady(map: L.Map): void {
    this.map = map;
    this.updateSearchCircle();
    this.renderTourMarkers();
  }

  onMapClick(coords: { lat: number; lng: number }): void {
    this.searchForm.patchValue({
      latitude: coords.lat.toFixed(6),
      longitude: coords.lng.toFixed(6)
    });
    this.centerSelected = true;
    this.centerCoords = L.latLng(coords.lat, coords.lng);
    this.updateSearchCircle();
  }

  search(): void {
    this.errorMessage = '';

    if (!this.centerSelected) {
      this.searchForm.markAllAsTouched();
      return;
    }

    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    const { latitude, longitude, radiusInKm } = this.searchForm.getRawValue();
    if (latitude === null || longitude === null || radiusInKm === null) {
      return;
    }

    this.pendingSearch = {
      lat: Number(latitude),
      lng: Number(longitude),
      radius: Number(radiusInKm)
    };
    this.searchAttempted = true;
    this.searchTrigger$.next();
  }

  onCardClick(tour: Tour, index: number): void {
    const key = this.tourKey(tour, index);
    this.selectTour(key, tour, index, true);
  }

  onMarkerClick(key: number, index: number): void {
    const tour = this.tours[index];
    this.selectTour(key, tour, index, false);
    this.scrollToCard(tour, index);
  }

  tourKey(tour: Tour, index: number): number {
    return tour.id ?? index;
  }

  cardId(tour: Tour, index: number): string {
    return `tour-card-${this.tourKey(tour, index)}`;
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

  private updateSearchCircle(): void {
    if (!this.map || !this.centerCoords) return;
    const radiusValue = Number(this.searchForm.get('radiusInKm')?.value);
    if (!radiusValue || Number.isNaN(radiusValue)) return;

    const radiusMeters = radiusValue * 1000;
    if (!this.searchCircle) {
      this.searchCircle = L.circle(this.centerCoords, {
        radius: radiusMeters,
        color: '#F17520',
        fillColor: '#F7C39D',
        fillOpacity: 0.18,
        weight: 2
      }).addTo(this.map);
    } else {
      this.searchCircle.setLatLng(this.centerCoords);
      this.searchCircle.setRadius(radiusMeters);
    }
  }

  private startRadarPulse(): void {
    if (!this.searchCircle) return;
    const element = this.searchCircle.getElement();
    if (!element) {
      window.setTimeout(() => this.startRadarPulse(), 60);
      return;
    }
    element.classList.remove('radar-pulse');
    void (element as any).offsetWidth;
    element.classList.add('radar-pulse');
  }

  private selectTour(key: number, tour: Tour, index: number, panToTour: boolean): void {
    this.selectedTourKey = key;
    this.activeCardKey = key;
    window.setTimeout(() => {
      if (this.activeCardKey === key) {
        this.activeCardKey = null;
      }
    }, 1200);

    this.highlightMarker(key);
    if (panToTour) {
      this.focusOnTour(tour, index);
    }
  }

  private focusOnTour(tour: Tour, index: number): void {
    if (!this.map) return;
    const coords = this.getTourCoords(tour);
    if (!coords) return;
    this.map.setView(coords, Math.max(this.map.getZoom(), 14));
    this.tourMarkers.get(this.tourKey(tour, index))?.openPopup();
  }

  private scrollToCard(tour: Tour, index: number): void {
    const element = document.getElementById(this.cardId(tour, index));
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  private renderTourMarkers(): void {
    if (!this.map) return;
    this.clearTourMarkers();

    this.tours.forEach((tour, index) => {
      const coords = this.getTourCoords(tour);
      if (!coords) return;
      const key = this.tourKey(tour, index);
      const marker = L.marker(coords, { icon: this.buildMarkerIcon(false) });

      const distanceLabel = tour.distanceInKm ? `<br/>${tour.distanceInKm.toFixed(1)} km away` : '';
      marker.bindPopup(`<b>${tour.name}</b>${distanceLabel}`);
      marker.on('click', () => this.onMarkerClick(key, index));
      marker.addTo(this.map!);

      this.tourMarkers.set(key, marker);
    });
  }

  private clearTourMarkers(): void {
    this.tourMarkers.forEach(marker => marker.removeFrom(this.map!));
    this.tourMarkers.clear();
    this.selectedTourKey = null;
  }

  private highlightMarker(key: number): void {
    this.tourMarkers.forEach((marker, markerKey) => {
      marker.setIcon(this.buildMarkerIcon(markerKey === key));
      marker.setZIndexOffset(markerKey === key ? 1000 : 0);
    });
  }

  private buildMarkerIcon(selected: boolean): L.DivIcon {
    return L.divIcon({
      className: selected ? 'tour-marker selected' : 'tour-marker',
      html: '<span></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }

  private getTourCoords(tour: Tour): [number, number] | null {
    const first = tour.keyPoints?.[0];
    if (!first || first.latitude === undefined || first.longitude === undefined) {
      return null;
    }
    return [first.latitude, first.longitude];
  }
}
