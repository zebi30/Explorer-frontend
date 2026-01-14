import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SocialEncounterService } from '../social-encounter.service';
import { GeolocationService } from '../geolocation.service';
import { EncountersService } from '../../encounters.service';
import { ChallengeDto } from '../../challenge.model';
import { SocialEncounterDto, SocialEncounterHeartbeatResponse } from '../social-encounter.model';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-active-social-encounter',
  templateUrl: './active-social-encounter.component.html',
  styleUrls: ['./active-social-encounter.component.css']
})
export class ActiveSocialEncounterComponent implements OnInit, OnDestroy {
  challenge?: ChallengeDto;
  socialEncounter?: SocialEncounterDto;
  challengeId!: number;
  
  isActive = false;
  isActivating = false;
  currentActiveCount = 0;
  requiredPeople = 0;
  stillInRadius = true;
  isCompleted = false;
  xpAwarded = 0;
  
  sessionStartTime?: Date;
  elapsedTime = '00:00';
  
  error = '';
  successMessage = '';
  
  private destroy$ = new Subject<void>();
  private heartbeatTimer?: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private socialEncounterService: SocialEncounterService,
    private geolocationService: GeolocationService,
    private encountersService: EncountersService
  ) {}

  ngOnInit(): void {
    this.challengeId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadChallenge();
  }

  ngOnDestroy(): void {
    this.stopHeartbeat();
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadChallenge(): void {
    this.encountersService.getById(this.challengeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (challenge) => {
          this.challenge = challenge;
          if (challenge.type !== 'Social') {
            this.error = 'This is not a Social Encounter!';
            return;
          }
          this.loadSocialEncounterConfig();
        },
        error: () => {
          this.error = 'Error loading challenge.';
        }
      });
  }

  loadSocialEncounterConfig(): void {
  this.socialEncounterService.getSocialEncounterByChallengeIdPublic(this.challengeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (config) => {
          this.socialEncounter = config;
          this.requiredPeople = config.requiredPeople;
        },
        error: () => {
          this.error = 'Error loading Social Encounter configuration.';
        }
      });
  }

  activateEncounter(): void {
    this.isActivating = true;
    this.error = '';
    
    this.geolocationService.getCurrentPosition()
      .pipe(
        takeUntil(this.destroy$),
        switchMap((position) => {
          return this.socialEncounterService.activateSocialEncounter(this.challengeId, {
            currentLatitude: position.latitude,
            currentLongitude: position.longitude
          });
        })
      )
      .subscribe({
        next: (response) => {
          this.isActivating = false;
          
          if (response.success) {
            this.isActive = true;
            this.currentActiveCount = response.currentActiveCount;
            this.requiredPeople = response.requiredPeople;
            this.stillInRadius = response.isWithinRadius;
            this.sessionStartTime = new Date();
            this.successMessage = response.message;
            
            // Start heartbeat
            this.startHeartbeat();
            this.startTimer();
          } else {
            this.error = response.message;
          }
        },
        error: (err) => {
          this.isActivating = false;
          this.error = err.error?.message || 'Failed to activate encounter. Please try again.';
        }
      });
  }

  startHeartbeat(): void {
    // Send heartbeat every 10 seconds
    this.heartbeatTimer = interval(10000)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          return this.geolocationService.getCurrentPosition();
        }),
        switchMap((position) => {
          return this.socialEncounterService.sendHeartbeat(this.challengeId, {
            currentLatitude: position.latitude,
            currentLongitude: position.longitude
          });
        })
      )
      .subscribe({
        next: (response) => {
          this.handleHeartbeatResponse(response);
        },
        error: (err) => {
          console.error('Heartbeat error:', err);
          this.error = 'Lost connection. Please check your internet.';
        }
      });
  }

  stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      this.heartbeatTimer.unsubscribe();
      this.heartbeatTimer = undefined;
    }
  }

  handleHeartbeatResponse(response: SocialEncounterHeartbeatResponse): void {
    this.currentActiveCount = response.currentActiveCount;
    this.requiredPeople = response.requiredPeople;
    this.stillInRadius = response.stillInRadius;
    
    if (response.isCompleted) {
      // Encounter completed! 🎉
      this.isCompleted = true;
      this.xpAwarded = response.xpAwarded || 0;
      this.stopHeartbeat();
      this.successMessage = response.message;
      
      // Show completion modal after 1 second
      setTimeout(() => {
        this.showCompletionModal();
      }, 10000);
    } else if (!response.stillInRadius) {
      // Left the radius
      this.error = response.message;
      this.isActive = false;
      this.stopHeartbeat();
    } else {
      this.successMessage = response.message;
    }
  }

  leaveEncounter(): void {
    const confirmed = confirm('Are you sure you want to leave this encounter?');
    if (!confirmed) return;
    
    this.socialEncounterService.deactivateSocialEncounter(this.challengeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.stopHeartbeat();
          this.isActive = false;
          this.successMessage = response.message;
          
          // Navigate back after 2 seconds
          setTimeout(() => {
            this.router.navigate(['/social-encounters']);
          }, 2000);
        },
        error: () => {
          this.error = 'Error leaving encounter.';
        }
      });
  }

  startTimer(): void {
    interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.sessionStartTime && this.isActive) {
          const elapsed = Math.floor((new Date().getTime() - this.sessionStartTime.getTime()) / 1000);
          const minutes = Math.floor(elapsed / 60);
          const seconds = elapsed % 60;
          this.elapsedTime = `${this.pad(minutes)}:${this.pad(seconds)}`;
        }
      });
  }

  pad(num: number): string {
    return num.toString().padStart(2, '0');
  }

  getProgressPercentage(): number {
    if (this.requiredPeople === 0) return 0;
    return Math.min((this.currentActiveCount / this.requiredPeople) * 100, 100);
  }

  showCompletionModal(): void {
    // This will be handled by the completion component
    // For now, just navigate
    this.router.navigate(['/social-encounters']);
  }

  goBack(): void {
    this.router.navigate(['/social-encounters']);
  }
}