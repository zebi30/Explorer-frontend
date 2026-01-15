import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { EncountersService } from '../../encounters.service';
import { SocialEncounterService } from '../social-encounter.service';
import { GeolocationService } from '../geolocation.service';
import { ChallengeDto } from '../../challenge.model';
import { SocialEncounterDto } from '../social-encounter.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MapComponent } from '../../../../shared/map/map.component'; 
interface SocialEncounterMarker {
  challenge: ChallengeDto;
  socialEncounter?: SocialEncounterDto;
  latitude: number;
  longitude: number;
  distance?: number;
  isInRadius: boolean;
  radiusMeters: number;
}

@Component({
  selector: 'app-social-encounter-map',
  templateUrl: './social-encounter-map.component.html',
  styleUrls: ['./social-encounter-map.component.css']
})
export class SocialEncounterMapComponent implements OnInit, OnDestroy {
    @ViewChild('mapRef') mapComponent?: MapComponent;

  markers: SocialEncounterMarker[] = [];
  selectedMarker?: SocialEncounterMarker;
  currentPosition?: { latitude: number; longitude: number };
  loading = false;
  error = '';
  mapCenter: [number, number] = [45.2396, 19.8227];
  mapZoom = 13;
  
  // Modal state for Misc challenges
  showCompletionModal = false;
  modalChallenge?: SocialEncounterMarker;
  completingChallenge = false;
  completionMessage = '';
  
  private destroy$ = new Subject<void>();

  constructor(
    private encountersService: EncountersService,
    private socialEncounterService: SocialEncounterService,
    private geolocationService: GeolocationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCurrentPosition();
    this.loadAllEncounters();
  }
  
  ngAfterViewInit(): void {
    setTimeout(() => this.updateMapMarkers(), 500);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCurrentPosition(): void {
    this.geolocationService.getCurrentPosition()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (position) => {
          this.currentPosition = {
            latitude: position.latitude,
            longitude: position.longitude
          };
          this.mapCenter = [position.latitude, position.longitude];
          this.updateDistances();
          this.updateMapMarkers();
        },
        error: (err) => {
          console.error('Geolocation error:', err);
          this.error = 'Could not get your location. Please enable location services.';
        }
      });
  }

  loadAllEncounters(): void {
    this.loading = true;
    this.encountersService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (challenges) => {
          const activeChallenges = challenges.filter(c => c.status === 'Active');
          
          activeChallenges.forEach(challenge => {
            if (challenge.id) {
              // For Social encounters, load the config
              if (challenge.type === 'Social') {
                this.socialEncounterService.getSocialEncounterByChallengeIdPublic(challenge.id)
                  .pipe(takeUntil(this.destroy$))
                  .subscribe({
                    next: (socialEncounter) => {
                      this.markers.push({
                        challenge,
                        socialEncounter,
                        latitude: challenge.latitude,
                        longitude: challenge.longitude,
                        isInRadius: false,
                        radiusMeters: socialEncounter.radiusMeters
                      });
                      this.updateDistances();
                    },
                    error: (err) => {
                      console.error('Error loading social encounter config:', err);
                    }
                  });
              } else {
                // For non-Social encounters, add directly with default radius
                this.markers.push({
                  challenge,
                  latitude: challenge.latitude,
                  longitude: challenge.longitude,
                  isInRadius: false,
                  radiusMeters: 100 // Default radius for non-social encounters
                });
                this.updateDistances();
              }
            }
          });
          
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Error loading encounters.';
          this.loading = false;
        }
      });
  }

  updateDistances(): void {
    if (!this.currentPosition) return;

    this.markers.forEach(marker => {
      const distance = this.geolocationService.calculateDistance(
        this.currentPosition!.latitude,
        this.currentPosition!.longitude,
        marker.latitude,
        marker.longitude
      );
      marker.distance = distance;
      marker.isInRadius = distance <= marker.radiusMeters;
    });

    // Sort by distance
    this.markers.sort((a, b) => (a.distance || 0) - (b.distance || 0));
        this.updateMapMarkers(); 

  }

  updateMapMarkers(): void {
    if (!this.mapComponent || !this.mapComponent.map) return;

    // Konvertuj markere u format koji setWaypoints() očekuje
    const waypoints = this.markers.map(m => ({
      latitude: m.latitude,
      longitude: m.longitude,
      name: m.challenge.title,
      description: `${m.challenge.description}<br><small>Type: ${m.challenge.type} | Radius: ${m.radiusMeters}m | XP: ${m.challenge.xp}</small>`,
      type: m.challenge.type,
      radius: m.radiusMeters,
      isInRadius: m.isInRadius
    }));

    // Pozovi postojeću metodu!
  this.mapComponent.setSimpleMarkers(waypoints); // 
  }

  selectMarker(marker: SocialEncounterMarker): void {
    this.selectedMarker = marker;
  }

  closeDetails(): void {
    this.selectedMarker = undefined;
  }

  joinEncounter(marker: SocialEncounterMarker): void {
    if (!marker.isInRadius) {
      alert('You are too far from the encounter location!');
      return;
    }
    
    // For Misc and Location challenges, show completion modal
    if (marker.challenge.type === 'Misc' || marker.challenge.type === 'Location') {
      this.modalChallenge = marker;
      this.showCompletionModal = true;
      this.completionMessage = '';
    } else if (marker.challenge.type === 'Social') {
      // For Social encounters, navigate to active encounter page
      this.router.navigate(['/social-encounter', marker.challenge.id]);
    } else {
      // For other types, generic handler
      this.router.navigate(['/encounters', marker.challenge.id]);
    }
  }

  getMapMarkers() {
    return this.markers.map(m => ({
      latitude: m.latitude,
      longitude: m.longitude,
      name: m.challenge.title,
      description: m.challenge.description,
      type: m.challenge.type,
      radius: m.radiusMeters,
      isInRadius: m.isInRadius
    }));
  }

  formatDistance(meters?: number): string {
    if (!meters) return 'Unknown';
    if (meters < 1000) return `${Math.round(meters)}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  }

  completeChallenge(): void {
    if (!this.modalChallenge || !this.currentPosition) return;

    this.completingChallenge = true;
    this.completionMessage = '';

    const request = {
      challengeId: this.modalChallenge.challenge.id!,
      currentLatitude: this.currentPosition.latitude,
      currentLongitude: this.currentPosition.longitude
    };

    this.encountersService.completeEncounter(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.completingChallenge = false;
          this.completionMessage = `🎉 ${response.message} +${response.xpAwarded} XP!`;
          
          // Close modal after 2 seconds
          setTimeout(() => {
            this.closeCompletionModal();
            // Reload encounters to update the list
            this.loadAllEncounters();
          }, 2000);
        },
        error: (err) => {
          this.completingChallenge = false;
          this.completionMessage = `❌ ${err.error?.message || 'Failed to complete challenge'}`;
        }
      });
  }

  closeCompletionModal(): void {
    this.showCompletionModal = false;
    this.modalChallenge = undefined;
    this.completionMessage = '';
  }
}