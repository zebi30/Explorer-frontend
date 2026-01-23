import { Component, Input, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { KeyPoint } from '../model/key-point.model';
import { TourAuthoringService } from '../../tour-authoring.service';
import { ActivatedRoute } from '@angular/router';
import { MapComponent } from 'src/app/shared/map/map.component'; 
import { TravelType } from '../model/tour.model';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { PublicEntityRequestService } from '../../public-entity-request.service';
import { EntityType } from '../../model/public-entity-request.model';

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

  currentImagePreview: SafeUrl | null = null;
  
  // Public key points functionality
  activeTab: 'create' | 'public' = 'create';
  publicKeyPoints: any[] = [];
  loadingPublicKeyPoints: boolean = false;

  @ViewChild(MapComponent) mapComponent!: MapComponent;

  keyPointForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    imagePath: new FormControl('', [Validators.required]),
    secret: new FormControl('', [Validators.required]),
    latitude: new FormControl(0, [Validators.required]),
    longitude: new FormControl(0, [Validators.required]),
    makePublic: new FormControl(false),
  });

  isFormVisible: boolean = false;

  constructor(
    private service: TourAuthoringService, 
    private route: ActivatedRoute, 
    private sanitizer: DomSanitizer,
    private publicEntityRequestService: PublicEntityRequestService
  ) {}

  ngOnInit(): void {
    this.loadKeyPoints();
    this.loadPublicKeyPoints();
  }

  loadPublicKeyPoints(): void {
    this.loadingPublicKeyPoints = true;
    this.publicEntityRequestService.getApprovedKeyPoints().subscribe({
      next: (keyPoints) => {
        this.publicKeyPoints = keyPoints;
        this.loadingPublicKeyPoints = false;
      },
      error: (err: any) => {
        console.error('Failed to load public key points', err);
        this.loadingPublicKeyPoints = false;
      }
    });
  }
  
  ngAfterViewInit(): void {
    setTimeout(() => {
        if (this.keyPoints.length > 0 && this.mapComponent) {
            this.shouldSyncToBackend = false; 
            this.mapComponent.setWaypoints(this.keyPoints);
        }
    }, 100);
  }

  loadKeyPoints(): void {
    this.service.getTour(this.tourId).subscribe(tour => {
      this.keyPoints = tour.keyPoints || [];
      this.tourDistance = tour.distanceInKm || 0;

      const normalized = this.normalizeDurations(tour);
      this.tourDurations = normalized || [];

      const car = this.tourDurations.find(d => d && (
          d.travelType === TravelType.CAR || 
          String(d.travelType).toUpperCase() === 'CAR' || 
          Number(d.travelType) === Number(TravelType.CAR)
      ));
      this.carDurationMinutes = car ? Number(car.minutes) : null;

      if(this.mapComponent && this.keyPoints.length > 0) {
        this.shouldSyncToBackend = false;
        this.mapComponent.setWaypoints(this.keyPoints);
      }
    });
  }

  private normalizeDurations(loaded: any): { travelType: any, minutes: number }[] {
    if (!loaded) return [];
    if (Array.isArray(loaded.durations) && loaded.durations.length > 0) return loaded.durations;

    const candidates = ['durations', 'Duration']; 
    for (const key of candidates) {
      const val = loaded[key];
      if (Array.isArray(val) && val.length > 0) {
          return val.map((d: any) => ({
              travelType: d.travelType || d.TravelType, 
              minutes: Number(d.minutes || d.Minutes)
          }));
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

        const normalized = this.normalizeDurations(updatedTour);
        if (normalized.length > 0) {
            this.tourDurations = normalized;
            const car = this.tourDurations.find(d => d && (
                d.travelType === TravelType.CAR || 
                String(d.travelType).toUpperCase() === 'CAR' || 
                Number(d.travelType) === Number(TravelType.CAR)
            ));

            this.carDurationMinutes = car ? Number(car.minutes) : this.carDurationMinutes;
        }

        // Ako je označeno da se napravi javnim, kreiraj zahtev
        if (this.keyPointForm.value.makePublic) {
          const newKeyPoint = this.keyPoints[this.keyPoints.length - 1];
          if (newKeyPoint && newKeyPoint.id) {
            this.createPublicRequest(newKeyPoint.id);
          }
        }

        this.keyPointForm.reset();
        this.currentImagePreview = null;
        this.isFormVisible = false;
 
        if (this.mapComponent) {
          this.shouldSyncToBackend = true;
          this.mapComponent.setWaypoints(this.keyPoints);        
        }
      },
      error: (err: any) => console.error(err)
    });
  }

  createPublicRequest(keyPointId: number): void {
    this.publicEntityRequestService.createRequest({
      entityType: EntityType.KeyPoint,
      entityId: keyPointId
    }).subscribe({
      next: (request) => {
        console.log('Public request created:', request);
        alert('Request to make this key point public has been submitted for admin approval.');
      },
      error: (err: any) => {
        console.error('Error creating public request:', err);
        if (err.status === 400) {
          alert('A public request already exists for this key point.');
        } else {
          alert('Failed to create public request. Please try again.');
        }
      }
    });
  }

  addPublicKeyPointToTour(publicKeyPoint: any): void {
    const kp: KeyPoint = {
      name: publicKeyPoint.name,
      description: publicKeyPoint.description,
      imagePath: publicKeyPoint.imagePath,
      secret: publicKeyPoint.secret || '',
      latitude: publicKeyPoint.latitude,
      longitude: publicKeyPoint.longitude,
    };

    this.service.addKeyPoint(this.tourId, kp).subscribe({
      next: (updatedTour) => {
        this.keyPoints = updatedTour.keyPoints || [];
        this.tourDistance = updatedTour.distanceInKm || 0;

        const normalized = this.normalizeDurations(updatedTour);
        if (normalized.length > 0) {
            this.tourDurations = normalized;
            const car = this.tourDurations.find(d => d && (
                d.travelType === TravelType.CAR || 
                String(d.travelType).toUpperCase() === 'CAR' || 
                Number(d.travelType) === Number(TravelType.CAR)
            ));
            this.carDurationMinutes = car ? Number(car.minutes) : null;
        }

        alert('Public key point added to your tour successfully!');
        
        if (this.mapComponent) {
          this.shouldSyncToBackend = true;
          this.mapComponent.setWaypoints(this.keyPoints);        
        }
      },
      error: (err: any) => {
        console.error('Failed to add public key point', err);
        alert('Failed to add public key point to tour. Please try again.');
      }
    });
  }

  switchTab(tab: 'create' | 'public'): void {
    this.activeTab = tab;
    if (tab === 'public' && this.publicKeyPoints.length === 0) {
      this.loadPublicKeyPoints();
    }
  }

  onDistanceChanged(distance: number): void {
    if (!this.shouldSyncToBackend) return;
    if (Math.abs(this.tourDistance - distance) < 0.01) return;

    this.tourDistance = distance;

    this.service.updateTourDistance(this.tourId, distance).subscribe({
      next: () => { console.log('Distance updated'); },
      error: (err: any) => { console.error('Failed to update distance', err); }
    });
  }

  onTourDurationsCalculated(durations: { travelType: TravelType, minutes: number }[]): void {

    this.tourDurations = durations.map(d => ({ travelType: d.travelType, minutes: d.minutes }));

    const carCalc = this.tourDurations.find(d => d && (
        d.travelType === TravelType.CAR || 
        String(d.travelType).toUpperCase() === 'CAR' || 
        Number(d.travelType) === Number(TravelType.CAR)
    ));
    this.carDurationMinutes = carCalc ? Number(carCalc.minutes) : null;
 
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

    const payload = durations.map(d => ({
      travelType: toBackendTravelType(d.travelType),
      minutes: Number(d.minutes)
    }));

    this.service.updateTourDurations(this.tourId, payload).subscribe({
      next: () => { console.log('Tour durations synced'); },
      error: (err: any) => { console.error('Duration sync error', err); }
    });
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file) return;

    this.service.uploadFile(file).subscribe({
      next: (response: any) => {
        let imagePath = response;
        if(typeof response === 'object' && response.url){
          imagePath = response.url;
        }
        this.keyPointForm.patchValue({ imagePath: imagePath });
        this.currentImagePreview = this.sanitizer.bypassSecurityTrustUrl(imagePath);
      },
      error: (err: any) => console.error('Upload failed', err)
    });
  }

  getImagePath(path: string): SafeUrl {
    if (!path) return '';

    if (path.includes('{"url":') || path.includes('url":')) {
      try {
        const parsed = JSON.parse(path);
        if (parsed.url) {
          path = parsed.url;
        }
      } catch (e) {
        const match = path.match(/"url":"(.*?)"/);
        if (match && match[1]) {
            path = match[1];
        }
      }
    }

    return this.sanitizer.bypassSecurityTrustUrl(path);
  }
}