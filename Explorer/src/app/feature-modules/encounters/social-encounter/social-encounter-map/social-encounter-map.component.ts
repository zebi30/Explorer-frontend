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
  socialEncounter: SocialEncounterDto;
  latitude: number;
  longitude: number;
  distance?: number;
  isInRadius: boolean;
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
  
  private destroy$ = new Subject<void>();

  constructor(
    private encountersService: EncountersService,
    private socialEncounterService: SocialEncounterService,
    private geolocationService: GeolocationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCurrentPosition();
    this.loadSocialEncounters();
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

  loadSocialEncounters(): void {
    this.loading = true;
    this.encountersService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (challenges) => {
          const socialChallenges = challenges.filter(c => 
            c.type === 'Social' && c.status === 'Active'
          );
          
          // Load Social Encounter config for each
          socialChallenges.forEach(challenge => {
            if (challenge.id) {
              this.socialEncounterService.getSocialEncounterByChallengeIdPublic(challenge.id)
                .pipe(takeUntil(this.destroy$))
                .subscribe({
                  next: (socialEncounter) => {
                    this.markers.push({
                      challenge,
                      socialEncounter,
                      latitude: challenge.latitude,
                      longitude: challenge.longitude,
                      isInRadius: false
                    });
                    this.updateDistances();
                  },
                  error: (err) => {
                    console.error('Error loading social encounter config:', err);
                  }
                });
            }
          });
          
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Error loading Social Encounters.';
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
      marker.isInRadius = distance <= marker.socialEncounter.radiusMeters;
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
      description: `${m.challenge.description}<br><small>Radius: ${m.socialEncounter.radiusMeters}m | XP: ${m.challenge.xp}</small>`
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
    
    // Navigate to active encounter component
    this.router.navigate(['/social-encounter', marker.challenge.id]);
  }

  getMapMarkers() {
    return this.markers.map(m => ({
      latitude: m.latitude,
      longitude: m.longitude,
      name: m.challenge.title,
      description: m.challenge.description,
      radius: m.socialEncounter.radiusMeters,
      isInRadius: m.isInRadius
    }));
  }

  formatDistance(meters?: number): string {
    if (!meters) return 'Unknown';
    if (meters < 1000) return `${Math.round(meters)}m`;
    return `${(meters / 1000).toFixed(1)}km`;
  }
}