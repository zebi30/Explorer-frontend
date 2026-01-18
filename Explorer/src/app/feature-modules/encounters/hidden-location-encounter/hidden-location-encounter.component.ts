import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { HiddenLocationAttempt, ProgressResponse } from '../model/hidden-location.model';
import { environment } from 'src/env/environment';
import { MapComponent } from 'src/app/shared/map/map.component';

@Component({
  selector: 'app-hidden-location-encounter',
  templateUrl: './hidden-location-encounter.component.html',
  styleUrls: ['./hidden-location-encounter.component.css'],
})
export class HiddenLocationEncounterComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('positionSimulator') mapComponent?: MapComponent;
  
  challenge: ChallengeDto | null = null;
  attempt: HiddenLocationAttempt | null = null;
  progress: ProgressResponse | null = null;
  
  loading = true;
  error: string | null = null;
  isStarting = false;
  isCompleted = false;
  
  currentLocation: { latitude: number; longitude: number } | null = null;
  simulatedPosition: { latitude: number; longitude: number } | null = null;
  useSimulator = true; // Use position simulator instead of GPS
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private encountersService: EncountersService
  ) {}

  ngOnInit(): void {
    const challengeId = Number(this.route.snapshot.paramMap.get('id'));
    if (challengeId) {
      this.loadChallenge(challengeId);
      this.checkActiveAttempt(challengeId);
    } else {
      this.error = 'Invalid challenge ID';
      this.loading = false;
    }
    
    // Set initial simulated position to challenge location if available
    if (this.challenge) {
      this.simulatedPosition = {
        latitude: this.challenge.latitude,
        longitude: this.challenge.longitude
      };
    }
  }
  
  ngAfterViewInit(): void {
    // Initialize map with challenge location
    setTimeout(() => {
      if (this.mapComponent && this.challenge) {
        this.initializeMap();
      }
    }, 500);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadChallenge(challengeId: number): void {
    this.encountersService.getById(challengeId).subscribe({
      next: (challenge) => {
        if (challenge.type !== 'Location') {
          this.error = 'This challenge is not a Hidden Location type';
          this.loading = false;
          return;
        }
        this.challenge = challenge;
        console.log('Challenge loaded:', challenge);
        console.log('Image path:', challenge.imagePath);
        
        // Set initial simulated position to challenge location
        this.simulatedPosition = {
          latitude: challenge.latitude,
          longitude: challenge.longitude
        };
        
        this.loading = false;
        
        // Initialize map after challenge is loaded
        setTimeout(() => {
          if (this.mapComponent) {
            this.initializeMap();
          }
        }, 500);
      },
      error: (err) => {
        this.error = 'Failed to load challenge';
        this.loading = false;
        console.error('Error loading challenge:', err);
      },
    });
  }
  
  initializeMap(): void {
    if (!this.mapComponent || !this.challenge) return;
    
    // Set map center to challenge location
    if (this.mapComponent.map) {
      this.mapComponent.map.setView(
        [this.challenge.latitude, this.challenge.longitude],
        15
      );
    }
    
    // Add marker for challenge location
    const markers = [{
      latitude: this.challenge.latitude,
      longitude: this.challenge.longitude,
      name: 'Target Location',
      description: 'Find this location',
      type: 'target'
    }];
    
    this.mapComponent.setSimpleMarkers(markers);
  }
  
  onMapClick(event: { lat: number; lng: number }): void {
    console.log('Map clicked at:', event.lat, event.lng);
    this.simulatedPosition = { latitude: event.lat, longitude: event.lng };
    this.currentLocation = this.simulatedPosition;
    
    // Update map with user position marker
    if (this.mapComponent && this.challenge) {
      const markers = [
        {
          latitude: this.challenge.latitude,
          longitude: this.challenge.longitude,
          name: 'Target Location',
          description: 'Find this location',
          type: 'target'
        },
        {
          latitude: event.lat,
          longitude: event.lng,
          name: 'Your Position',
          description: 'Current simulated position',
          type: 'user'
        }
      ];
      this.mapComponent.setSimpleMarkers(markers);
    }
  }

  checkActiveAttempt(challengeId: number): void {
    this.encountersService.getActiveHiddenLocationAttempt(challengeId).subscribe({
      next: (attempt) => {
        this.attempt = attempt;
        if (attempt && !attempt.isSuccessful) {
          this.startProgressPolling();
        }
      },
      error: () => {
        // No active attempt, that's OK
      },
    });
  }

  startChallenge(): void {
    if (!this.simulatedPosition || !this.challenge?.id || this.isStarting) {
      return;
    }

    this.isStarting = true;
    this.error = null;

    this.encountersService
      .startHiddenLocation({
        challengeId: this.challenge.id,
        userLatitude: this.simulatedPosition.latitude,
        userLongitude: this.simulatedPosition.longitude,
      })
      .subscribe({
        next: (attempt) => {
          this.attempt = attempt;
          this.isStarting = false;
          this.startProgressPolling();
        },
        error: (err) => {
          this.isStarting = false;
          if (err.error?.message) {
            this.error = err.error.message;
          } else if (err.status === 400) {
            this.error = 'You must be within 5 meters of the location to start the challenge';
          } else {
            this.error = 'Failed to start challenge. Please try again.';
          }
          console.error('Error starting challenge:', err);
        },
      });
  }

  startProgressPolling(): void {
    interval(5000)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          if (!this.simulatedPosition || !this.attempt?.id) {
            return [];
          }
          return this.encountersService.updateHiddenLocationProgress({
            attemptId: this.attempt.id,
            userLatitude: this.simulatedPosition.latitude,
            userLongitude: this.simulatedPosition.longitude,
          });
        })
      )
      .subscribe({
        next: (progress) => {
          this.progress = progress;
          if (progress.isSuccessful) {
            this.onChallengeCompleted();
          }
        },
        error: (err) => {
          console.error('Error updating progress:', err);
        },
      });
  }

  onChallengeCompleted(): void {
    this.isCompleted = true;
    this.destroy$.next(); // Stop polling
    // Don't automatically navigate back - let user view completion and go back manually
  }

  getProgressPercentage(): number {
    if (!this.progress) return 0;
    return (this.progress.secondsInRadius / 30) * 100;
  }

  getDistanceText(): string {
    if (!this.progress) return 'Calculating...';
    const distance = this.progress.distanceToTarget;
    if (distance < 1) {
      return `${(distance * 100).toFixed(0)}cm`;
    }
    return `${distance.toFixed(1)}m`;
  }

  calculateDistance(challenge: ChallengeDto): number | null {
    if (!this.simulatedPosition) return null;

    const R = 6371e3; // Earth's radius in meters
    const φ1 = (this.simulatedPosition.latitude * Math.PI) / 180;
    const φ2 = (challenge.latitude * Math.PI) / 180;
    const Δφ = ((challenge.latitude - this.simulatedPosition.latitude) * Math.PI) / 180;
    const Δλ = ((challenge.longitude - this.simulatedPosition.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  getDistance(): number {
    if (!this.challenge) return Infinity;
    return this.calculateDistance(this.challenge) ?? Infinity;
  }

  goBack(): void {
    this.location.back();
  }

  getImageUrl(): string {
    if (!this.challenge) return 'assets/challenges/placeholder.svg';
    
    if (this.challenge.imagePath) {
      // If path starts with /, add base URL without /api/
      if (this.challenge.imagePath.startsWith('/')) {
        const baseUrl = environment.apiHost.replace('/api/', '/').replace('/api', '');
        return baseUrl + this.challenge.imagePath;
      }
      // If full URL, use as-is
      if (this.challenge.imagePath.startsWith('http')) {
        return this.challenge.imagePath;
      }
      // Otherwise add base URL
      const baseUrl = environment.apiHost.replace('/api/', '/').replace('/api', '');
      return baseUrl + '/' + this.challenge.imagePath;
    }
    
    // Fallback to challenge ID based image
    return `assets/challenges/challenge-${this.challenge.id}.jpg`;
  }
}
