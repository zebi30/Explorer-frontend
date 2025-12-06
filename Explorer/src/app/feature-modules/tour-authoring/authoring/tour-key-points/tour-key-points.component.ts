import { Component, Input, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { KeyPoint } from '../model/key-point.model';
import { TourAuthoringService } from '../../tour-authoring.service';
import { ActivatedRoute } from '@angular/router';
import { MapComponent } from 'src/app/shared/map/map.component'; 
import { TravelType } from '../model/tour.model';

@Component({
  selector: 'xp-tour-key-points',
  templateUrl: './tour-key-points.component.html',
  styleUrls: ['./tour-key-points.component.css']
})
export class TourKeyPointsComponent implements OnInit, AfterViewInit {
  @Input() tourId!: number; 
  keyPoints: KeyPoint[] = [];
  tourDistance: number = 0;
  tourDurations: { travelType: number | string, minutes: number }[] = [];
  carDurationMinutes: number | null = null;
  
  private shouldSyncToBackend: boolean = false;

  @ViewChild(MapComponent) mapComponent!: MapComponent;

  keyPointForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    imagePath: new FormControl('', [Validators.required]),
    secret: new FormControl('', [Validators.required]),
    latitude: new FormControl(0, [Validators.required]),
    longitude: new FormControl(0, [Validators.required]),
  });

  isFormVisible: boolean = false;

  constructor(private service: TourAuthoringService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.loadKeyPoints();
  }
  ngAfterViewInit(): void {
    if (this.keyPoints.length > 0 && this.mapComponent) {
      this.mapComponent.setWaypoints(this.keyPoints);
    }
  }

  loadKeyPoints(): void {
    this.service.getTour(this.tourId).subscribe(tour => {
      this.keyPoints = tour.keyPoints || [];
      this.tourDistance = tour.distanceInKm || 0;
<<<<<<< HEAD

      const normalized = this.normalizeDurations(tour);
      this.tourDurations = normalized || [];
=======
      this.tourDurations = (tour as any).durations || [];
>>>>>>> 6739033 (Frontend changes needed for duration calculation implemented)
      const car = this.tourDurations.find(d => d && (d.travelType === TravelType.CAR || String(d.travelType).toUpperCase() === 'CAR' || Number(d.travelType) === Number(TravelType.CAR)));
      this.carDurationMinutes = car ? Number(car.minutes) : null;
      if(this.mapComponent && this.keyPoints.length > 0) {
        this.mapComponent.setWaypoints(this.keyPoints);
      }
    });
  }

  private normalizeDurations(loaded: any): { travelType: any, minutes: number }[] {
    if (!loaded) return [];

    if (Array.isArray(loaded.durations) && loaded.durations.length > 0) return loaded.durations;

    const candidates = ['duration'];
    for (const key of candidates) {
      const val = loaded[key];
      if (Array.isArray(val) && val.length > 0) {
        try {
          const normalized = val.map((d: any) => {
            const normalizeType = (t: any): number => {
              if (typeof t === 'number' && !isNaN(t)) return Number(t);
              const s = String(t).toUpperCase();
              if (s === 'WALK' || s === '0') return 0;
              if (s === 'BIKE' || s === '1') return 1;
              if (s === 'CAR' || s === '2') return 2;
              return 0;
            };
            return {
              travelType: normalizeType(d.travelType ),
              minutes: Number(d.minutes)
            };
          });
          return normalized;
        } catch (e) {

        }
      }
    }

    return [];
  }

  onMapClick(event: { lat: number; lng: number }): void {
    this.isFormVisible = true;
    this.keyPointForm.patchValue({
      latitude: event.lat,
      longitude: event.lng
    });
  }

  addKeyPoint(): void {
    if (this.keyPointForm.invalid) return;

    const kp: KeyPoint = {
      name: this.keyPointForm.value.name || '',
      description: this.keyPointForm.value.description || '',
      imagePath: this.keyPointForm.value.imagePath || '',
      secret: this.keyPointForm.value.secret || '',
      latitude: this.keyPointForm.value.latitude || 0,
      longitude: this.keyPointForm.value.longitude || 0,
    };

    this.service.addKeyPoint(this.tourId, kp).subscribe({
      next: (updatedTour) => {
        this.keyPoints = updatedTour.keyPoints || [];
        this.tourDistance = updatedTour.distanceInKm || 0;
        this.tourDurations = (updatedTour as any).durations || this.tourDurations;
        const carUpdated = this.tourDurations.find(d => d && (d.travelType === TravelType.CAR || String(d.travelType).toUpperCase() === 'CAR' || Number(d.travelType) === Number(TravelType.CAR)));
        this.carDurationMinutes = carUpdated ? Number(carUpdated.minutes) : this.carDurationMinutes;
        this.keyPointForm.reset();
        this.isFormVisible = false;
 
        if (this.mapComponent) {
          this.mapComponent.setWaypoints(this.keyPoints);
          this.shouldSyncToBackend = true;
          this.mapComponent.calculateDurations();
        }
      },
      error: (err) => { console.error('addKeyPoint failed', err); }
    });
  }
  onDistanceChanged(distance: number): void {
    if (!this.shouldSyncToBackend) return;

    if (Math.abs(this.tourDistance - distance) < 0.01) return;

    this.tourDistance = distance;

    this.service.updateTourDistance(this.tourId, distance).subscribe({
      next: () => { console.log('Tour distance updated', this.tourId, distance); },
      error: (err) => { console.error('Failed to update distance', err); }
    });
  }
  onTourDurationsCalculated(durations: { travelType: TravelType, minutes: number }[]) {
<<<<<<< HEAD
    // Always update the local display so the badge shows when durations are calculated.
    this.tourDurations = durations.map(d => ({ travelType: d.travelType, minutes: d.minutes }));
    const carCalc = this.tourDurations.find(d => d && (d.travelType === TravelType.CAR || String(d.travelType).toUpperCase() === 'CAR' || Number(d.travelType) === Number(TravelType.CAR)));
    this.carDurationMinutes = carCalc ? Number(carCalc.minutes) : null;

    // If we shouldn't sync to backend, stop here. When shouldSyncToBackend is true,
    // fall through and send the normalized payload to the server.
=======
>>>>>>> 6739033 (Frontend changes needed for duration calculation implemented)
    if (!this.shouldSyncToBackend) return;

    this.shouldSyncToBackend = false;

    const toBackendTravelType = (t: any): number => {
      if (typeof t === 'number' && !isNaN(t)) return Number(t);
      const s = String(t).toUpperCase();
      if (s === 'WALK' || s === '0') return 0;
      if (s === 'BIKE' || s === '1') return 1;
      if (s === 'CAR' || s === '2') return 2;
      return 0;
    };

    const payload: { travelType: number, minutes: number }[] = durations.map(d => ({
      travelType: toBackendTravelType(d.travelType),
      minutes: Number(d.minutes)
    }));

<<<<<<< HEAD
=======
    // Update local display immediately
    this.tourDurations = durations.map(d => ({ travelType: d.travelType, minutes: d.minutes }));
    const carCalc = this.tourDurations.find(d => d && (d.travelType === TravelType.CAR || String(d.travelType).toUpperCase() === 'CAR' || Number(d.travelType) === Number(TravelType.CAR)));
    this.carDurationMinutes = carCalc ? Number(carCalc.minutes) : null;

>>>>>>> 6739033 (Frontend changes needed for duration calculation implemented)
    this.service.updateTourDurations(this.tourId, payload).subscribe({
      next: () => { console.log('Tour durations synced', this.tourId); },
      error: (err) => { console.error('Duration sync error', err); }
    });
  }





}