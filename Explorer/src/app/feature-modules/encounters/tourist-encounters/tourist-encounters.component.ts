import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { EncounterCompletionRequest } from '../model/encounter-responses.model';
import { TouristXpProfile } from '../model/tourist-xp-profile.model';

@Component({
  selector: 'app-tourist-encounters',
  templateUrl: './tourist-encounters.component.html',
  styleUrls: ['./tourist-encounters.component.css'],
})
export class TouristEncountersComponent implements OnInit {
  availableChallenges: ChallengeDto[] = [];
  completedChallengeIds: number[] = [];
  profile: TouristXpProfile | null = null;
  loading = true;
  error: string | null = null;
  selectedChallenge: ChallengeDto | null = null;
  currentLocation: { latitude: number; longitude: number } | null = null;
  completionMessage: string | null = null;
  isCompleting = false;

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    this.loadData();
    this.getCurrentLocation();
  }

  loadData(): void {
    this.loading = true;
    this.error = null;

    // Load profile and challenges in parallel
    forkJoin({
      profile: this.encountersService.getTouristProfile(),
      challenges: this.encountersService.getActiveChallenges(),
      completions: this.encountersService.getCompletedEncounters()
    }).subscribe({
      next: ({ profile, challenges, completions }) => {
        this.profile = profile;
        this.availableChallenges = challenges.availableChallenges;
        this.completedChallengeIds = completions.map(c => c.challengeId);
        console.log('Completed encounters from backend:', completions);
        console.log('Completed challenge IDs:', this.completedChallengeIds);
        console.log('Available challenges:', this.availableChallenges);
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load data. Please try again later.';
        this.loading = false;
        console.error('Error loading data:', err);
      },
    });
  }

  getCurrentLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.currentLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  }

  selectChallenge(challenge: ChallengeDto): void {
    this.selectedChallenge = challenge;
    this.completionMessage = null;
  }

  closeDetails(): void {
    this.selectedChallenge = null;
    this.completionMessage = null;
  }

  calculateDistance(challenge: ChallengeDto): number | null {
    if (!this.currentLocation) return null;

    const R = 6371e3; // Earth's radius in meters
    const φ1 = (this.currentLocation.latitude * Math.PI) / 180;
    const φ2 = (challenge.latitude * Math.PI) / 180;
    const Δφ = ((challenge.latitude - this.currentLocation.latitude) * Math.PI) / 180;
    const Δλ = ((challenge.longitude - this.currentLocation.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  isNearby(challenge: ChallengeDto): boolean {
    const distance = this.calculateDistance(challenge);
    return distance !== null && distance <= 50;
  }

  isCompleted(challengeId: number): boolean {
    return this.completedChallengeIds.includes(challengeId);
  }

  canComplete(challenge: ChallengeDto): boolean {
    return (
      !this.isCompleted(challenge.id!) &&
      this.isNearby(challenge) &&
      !this.isCompleting
    );
  }

  completeChallenge(): void {
    if (!this.selectedChallenge || !this.currentLocation || !this.canComplete(this.selectedChallenge)) {
      return;
    }

    this.isCompleting = true;
    this.completionMessage = null;

    const request: EncounterCompletionRequest = {
      challengeId: this.selectedChallenge.id!,
      currentLatitude: this.currentLocation.latitude,
      currentLongitude: this.currentLocation.longitude,
    };

    this.encountersService.completeEncounter(request).subscribe({
      next: (response) => {
        this.isCompleting = false;
        if (response.success) {
          this.completionMessage = response.message;
          if (response.leveledUp) {
            this.completionMessage += ` 🎉 You leveled up to Level ${response.newLevel}!`;
          }
          this.profile = response.profile;
          this.completedChallengeIds.push(this.selectedChallenge!.id!);
          
          // Don't reload all challenges - just close details after delay
          setTimeout(() => {
            this.closeDetails();
          }, 3000);
        } else {
          this.completionMessage = response.message;
        }
      },
      error: (err) => {
        this.isCompleting = false;
        this.completionMessage = 'Failed to complete encounter. Please try again.';
        console.error('Error completing encounter:', err);
      },
    });
  }

  getDistanceText(challenge: ChallengeDto): string {
    const distance = this.calculateDistance(challenge);
    if (distance === null) return 'Location unknown';
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)}km away`;
  }
}
