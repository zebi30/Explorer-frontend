import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { EncountersService } from '../../encounters.service';
import { SocialEncounterService } from '../social-encounter.service';
import { GeolocationService } from '../geolocation.service';
import { ChallengeDto } from '../../challenge.model';
import { SocialEncounterDto } from '../social-encounter.model';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MapComponent } from '../../../../shared/map/map.component';
import { environment } from 'src/env/environment'; 
interface SocialEncounterMarker {
  challenge: ChallengeDto;
  socialEncounter?: SocialEncounterDto;
  latitude: number;
  longitude: number;
  distance?: number;
  isInRadius: boolean;
  radiusMeters: number;
  isCompleted?: boolean;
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
  simulatedPosition?: { latitude: number; longitude: number };
  useSimulator = true; // Use position simulator instead of GPS
  loading = false;
  error = '';
  completedChallengeIds: number[] = [];
  mapCenter: [number, number] = [45.2396, 19.8227];
  mapZoom = 13;
  showPositionSimulator = false;
  
  // Modal state for Misc challenges
  showCompletionModal = false;
  modalChallenge?: SocialEncounterMarker;
  completingChallenge = false;
  completionMessage = '';
  
  // Hidden Location modal state
  showHiddenLocationModal = false;
  hiddenLocationAttempt: any = null;
  hiddenLocationProgress: any = null;
  hiddenLocationError: string | null = null;
  isStartingHiddenLocation = false;
  hiddenLocationCompleted = false;
  
  private destroy$ = new Subject<void>();

  constructor(
    private encountersService: EncountersService,
    private socialEncounterService: SocialEncounterService,
    private geolocationService: GeolocationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Check if returning from completed encounter
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras?.state || window.history.state;
    
    this.loadCurrentPosition();
    this.loadCompletedChallenges();
    this.loadAllEncounters();
    
    // Reload if coming back from completed encounter
    if (state?.encounterCompleted) {
      console.log('🔄 Reloading completed challenges after encounter completion');
      setTimeout(() => {
        this.loadCompletedChallenges();
        this.loadAllEncounters();
      }, 1000);
    }
  }
  
  ngAfterViewInit(): void {
    setTimeout(() => this.updateMapMarkers(), 500);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCompletedChallenges(): void {
    console.log('🔍 Loading completed challenges from backend...');
    this.encountersService.getCompletedEncounters()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (completions) => {
          console.log('⚠️⚠️⚠️ BACKEND RESPONSE - Completed encounters:', completions);
          console.log('⚠️⚠️⚠️ Number of completed challenges returned by backend:', completions.length);
          this.completedChallengeIds = completions.map(c => c.challengeId);
          console.log('MAP - Completed encounters from backend:', completions);
          console.log('MAP - Completed challenge IDs:', this.completedChallengeIds);
          this.updateMarkerCompletionStatus();
        },
        error: (err) => {
          console.error('Error loading completed challenges:', err);
        }
      });
  }

  updateMarkerCompletionStatus(): void {
    this.markers.forEach(marker => {
      marker.isCompleted = this.completedChallengeIds.includes(marker.challenge.id!);
      console.log(`Marker ${marker.challenge.title} (ID: ${marker.challenge.id}) - isCompleted: ${marker.isCompleted}`);
    });
  }

  loadCurrentPosition(): void {
    // Set default position to map center - user will use simulator
    this.simulatedPosition = {
      latitude: this.mapCenter[0],
      longitude: this.mapCenter[1]
    };
    this.currentPosition = this.simulatedPosition;
    this.updateDistances();
    this.updateMapMarkers();
  }
  
  onMapClick(event: { lat: number; lng: number }): void {
    console.log('Position set to:', event.lat, event.lng);
    this.simulatedPosition = { latitude: event.lat, longitude: event.lng };
    this.currentPosition = this.simulatedPosition;
    
    // Notify GeolocationService to use simulated position for API calls
    this.geolocationService.setSimulatedPosition(event.lat, event.lng);
    
    this.updateDistances();
    this.updateMapMarkers();
  }

  loadAllEncounters(): void {
    this.loading = true;
    // Clear existing markers to prevent duplication
    this.markers = [];
    this.encountersService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (challenges) => {
          const activeChallenges = challenges.filter(c => c.status === 'Active');
          
          activeChallenges.forEach(challenge => {
            if (challenge.id) {
              const isCompleted = this.completedChallengeIds.includes(challenge.id);
              
              // For Social encounters, load the config
              if (challenge.type === 'Social') {
                this.socialEncounterService.getSocialEncounterByChallengeIdPublic(challenge.id)
                  .pipe(takeUntil(this.destroy$))
                  .subscribe({
                    next: (socialEncounter) => {
                      // Proveri da li je response validan
                      if (socialEncounter && socialEncounter.radiusMeters) {
                        this.markers.push({
                          challenge,
                          socialEncounter,
                          latitude: challenge.latitude,
                          longitude: challenge.longitude,
                          isInRadius: false,
                          radiusMeters: socialEncounter.radiusMeters,
                          isCompleted
                        });
                      } else {
                        // Backend vratio success ali sa null/undefined - koristi radius sa challenge-a ili default
                        const radius = challenge.activationRadiusMeters || 100;
                        console.log(`ℹ️ Challenge ${challenge.id} (${challenge.title}) using radius from challenge: ${radius}m`);
                        this.markers.push({
                          challenge,
                          latitude: challenge.latitude,
                          longitude: challenge.longitude,
                          isInRadius: false,
                          radiusMeters: radius,
                          isCompleted
                        });
                      }
                      this.updateDistances();
                    },
                    error: (err) => {
                      // Backend vratio error (404) - koristi radius sa challenge-a ili default
                      const radius = challenge.activationRadiusMeters || 100;
                      console.log(`ℹ️ Challenge ${challenge.id} (${challenge.title}) using radius from challenge: ${radius}m`);
                      this.markers.push({
                        challenge,
                        latitude: challenge.latitude,
                        longitude: challenge.longitude,
                        isInRadius: false,
                        radiusMeters: radius,
                        isCompleted
                      });
                      this.updateDistances();
                    }
                  });
              } else {
                // For non-Social encounters, add directly with radius from challenge or default
                const radius = challenge.activationRadiusMeters || 100;
                this.markers.push({
                  challenge,
                  latitude: challenge.latitude,
                  longitude: challenge.longitude,
                  isInRadius: false,
                  radiusMeters: radius,
                  isCompleted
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
    
    // Dodaj korisnikovu poziciju ako postoji
    if (this.simulatedPosition) {
      waypoints.push({
        latitude: this.simulatedPosition.latitude,
        longitude: this.simulatedPosition.longitude,
        name: '📍 Your Position',
        description: 'Your current location',
        type: 'Misc', // Use Misc type for user marker
        radius: 0,
        isInRadius: false
      } as any);
    }

    // Pozovi postojeću metodu bez automatskog fit-a
    this.mapComponent.setSimpleMarkers(waypoints, false);
  }

  selectMarker(marker: SocialEncounterMarker): void {
    this.selectedMarker = marker;
  }

  closeDetails(): void {
    this.selectedMarker = undefined;
  }

  joinEncounter(marker: SocialEncounterMarker): void {
    if (!marker.isInRadius) {
      alert('You are too far from the encounter location! Use the position simulator to move closer.');
      return;
    }
    
    if (marker.isCompleted) {
      alert('You have already completed this encounter!');
      return;
    }
    
    // For Misc challenges, show completion modal
    if (marker.challenge.type === 'Misc') {
      this.modalChallenge = marker;
      this.showCompletionModal = true;
      this.completionMessage = '';
    } else if (marker.challenge.type === 'Location') {
      // For Location encounters, show hidden location modal
      this.startHiddenLocationChallenge(marker);
    } else if (marker.challenge.type === 'Social') {
      // For Social encounters, navigate to active encounter page
      this.router.navigate(['/social-encounter', marker.challenge.id]);
    } else {
      // For other types, generic handler
      this.router.navigate(['/encounters', marker.challenge.id]);
    }
  }
  
  startHiddenLocationChallenge(marker: SocialEncounterMarker): void {
    console.log('Starting hidden location challenge:', marker);
    console.log('Challenge data:', marker.challenge);
    console.log('Image path:', marker.challenge.imagePath);
    
    this.modalChallenge = marker;
    this.showHiddenLocationModal = true;
    this.hiddenLocationError = null;
    this.hiddenLocationCompleted = false;
    
    // Check if there's an active attempt
    this.encountersService.getActiveHiddenLocationAttempt(marker.challenge.id!)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (attempt) => {
          if (attempt && !attempt.isSuccessful) {
            this.hiddenLocationAttempt = attempt;
            this.startHiddenLocationProgressPolling();
          }
        },
        error: () => {
          // No active attempt
        }
      });
  }
  
  startHiddenLocationEncounter(): void {
    if (!this.modalChallenge || !this.simulatedPosition || this.isStartingHiddenLocation) {
      return;
    }
    
    this.isStartingHiddenLocation = true;
    this.hiddenLocationError = null;
    
    this.encountersService.startHiddenLocation({
      challengeId: this.modalChallenge.challenge.id!,
      userLatitude: this.simulatedPosition.latitude,
      userLongitude: this.simulatedPosition.longitude
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (attempt) => {
          this.hiddenLocationAttempt = attempt;
          this.isStartingHiddenLocation = false;
          this.startHiddenLocationProgressPolling();
        },
        error: (err) => {
          this.isStartingHiddenLocation = false;
          if (err.error?.message) {
            this.hiddenLocationError = err.error.message;
          } else {
            this.hiddenLocationError = 'You must be within 5 meters of the location to start';
          }
        }
      });
  }
  
  startHiddenLocationProgressPolling(): void {
    interval(5000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (!this.simulatedPosition || !this.hiddenLocationAttempt?.id) {
          return;
        }
        
        this.encountersService.updateHiddenLocationProgress({
          attemptId: this.hiddenLocationAttempt.id,
          userLatitude: this.simulatedPosition.latitude,
          userLongitude: this.simulatedPosition.longitude
        }).subscribe({
          next: (progress) => {
            console.log('Progress response:', progress);
            this.hiddenLocationProgress = progress;
            if (progress.isSuccessful) {
              console.log('Challenge completed! XP awarded:', progress.xpAwarded, 'Level up:', progress.leveledUp);
              this.onHiddenLocationCompleted();
            }
          },
          error: (err) => {
            console.error('Error updating progress:', err);
          }
        });
      });
  }
  
  onHiddenLocationCompleted(): void {
    this.hiddenLocationCompleted = true;
    
    // Mark challenge as completed instead of removing it
    if (this.modalChallenge && this.modalChallenge.challenge.id) {
      const completedChallengeId = this.modalChallenge.challenge.id;
      this.completedChallengeIds.push(completedChallengeId);
      
      // Update marker completion status
      const marker = this.markers.find(m => m.challenge.id === completedChallengeId);
      if (marker) {
        marker.isCompleted = true;
      }
      
      this.updateMapMarkers();
    }
    
    setTimeout(() => {
      this.closeHiddenLocationModal();
    }, 3000);
  }
  
  closeHiddenLocationModal(): void {
    this.showHiddenLocationModal = false;
    this.modalChallenge = undefined;
    this.hiddenLocationAttempt = null;
    this.hiddenLocationProgress = null;
    this.hiddenLocationError = null;
    this.isStartingHiddenLocation = false;
    this.hiddenLocationCompleted = false;
  }
  
  getHiddenLocationProgressPercentage(): number {
    if (!this.hiddenLocationProgress) return 0;
    return (this.hiddenLocationProgress.secondsInRadius / 30) * 100;
  }
  
  getHiddenLocationDistanceText(): string {
    if (!this.hiddenLocationProgress) return 'Calculating...';
    const distance = this.hiddenLocationProgress.distanceToTarget;
    if (distance < 1) {
      return `${(distance * 100).toFixed(0)}cm`;
    }
    return `${distance.toFixed(1)}m`;
  }
  
  getHiddenLocationImageUrl(): string {
    if (!this.modalChallenge?.challenge) {
      console.log('No modal challenge');
      return 'assets/challenges/placeholder.svg';
    }
    const challenge = this.modalChallenge.challenge;
    
    console.log('Challenge image path:', challenge.imagePath);
    
    if (challenge.imagePath) {
      // Remove /api from environment URL for images
      const baseUrl = environment.apiHost.replace('/api', '');
      
      if (challenge.imagePath.startsWith('/')) {
        const imageUrl = baseUrl + challenge.imagePath;
        console.log('Image URL:', imageUrl);
        return imageUrl;
      }
      if (challenge.imagePath.startsWith('http')) {
        console.log('Full URL:', challenge.imagePath);
        return challenge.imagePath;
      }
      const imageUrl = baseUrl + '/' + challenge.imagePath;
      console.log('Constructed URL:', imageUrl);
      return imageUrl;
    }
    
    console.warn('⚠️ Backend returned null imagePath for challenge:', challenge.id, challenge.title);
    console.warn('This is a BACKEND issue - images are not being saved properly.');
    return `assets/challenges/placeholder.svg`;
  }
  
  calculateDistanceToChallenge(): number {
    if (!this.simulatedPosition || !this.modalChallenge) return Infinity;
    
    return this.geolocationService.calculateDistance(
      this.simulatedPosition.latitude,
      this.simulatedPosition.longitude,
      this.modalChallenge.latitude,
      this.modalChallenge.longitude
    );
  }
  
  // Helper za console log u template
  console = console;
  
  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/challenges/placeholder.svg';
    console.log('Failed to load image, using placeholder');
  }
  
  getFormattedCompletionMessage(): string {
    if (!this.completionMessage) return '';
    return this.completionMessage.replace(/\n/g, '<br>');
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
    if (!this.modalChallenge || !this.simulatedPosition) return;

    this.completingChallenge = true;
    this.completionMessage = '';

    const request = {
      challengeId: this.modalChallenge.challenge.id!,
      currentLatitude: this.simulatedPosition.latitude,
      currentLongitude: this.simulatedPosition.longitude
    };

    this.encountersService.completeEncounter(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.completingChallenge = false;
          
          // Display XP and level info
          let message = `🎉 ${response.message}\n+${response.xpAwarded} XP!`;
          if (response.leveledUp) {
            message += `\n\n🎊 LEVEL UP! You are now level ${response.newLevel}!`;
            if (response.newLevel && response.newLevel >= 10) {
              message += `\n\n✨ You can now create your own challenges!`;
            }
          }
          this.completionMessage = message;
          
          // Mark challenge as completed instead of removing it
          const completedChallengeId = this.modalChallenge?.challenge.id;
          if (completedChallengeId) {
            this.completedChallengeIds.push(completedChallengeId);
            
            // Update marker completion status
            const marker = this.markers.find(m => m.challenge.id === completedChallengeId);
            if (marker) {
              marker.isCompleted = true;
            }
            
            this.updateMapMarkers();
          }
          
          // Close modal after showing message
          setTimeout(() => {
            this.closeCompletionModal();
          }, 3000);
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