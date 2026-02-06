import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SocialEncounterService } from '../social-encounter.service';
import { GeolocationService } from '../geolocation.service';
import { EncountersService } from '../../encounters.service';
import { ChallengeDto } from '../../challenge.model';
import { SocialEncounterDto, SocialEncounterHeartbeatResponse } from '../social-encounter.model';
import { EncounterCompletion } from '../../model/encounter-completion.model';
import { EncounterCompletionRequest } from '../../model/encounter-responses.model';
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
  private lastKnownPosition?: { latitude: number; longitude: number };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private socialEncounterService: SocialEncounterService,
    private geolocationService: GeolocationService,
    private encountersService: EncountersService
  ) {}

  ngOnInit(): void {
    // Subscribe to route params to handle navigation between different encounters
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.challengeId = Number(params.get('id'));
        this.resetState();
        this.checkIfCompleted();
        this.loadChallenge();
      });
  }

  resetState(): void {
    this.isActive = false;
    this.isActivating = false;
    this.isCompleted = false;
    this.error = '';
    this.successMessage = '';
    this.stopHeartbeat();
  }

  checkIfCompleted(): void {
    this.encountersService.getCompletedEncounters()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (completed: EncounterCompletion[]) => {
          const alreadyCompleted = completed.some((c: EncounterCompletion) => c.challengeId === this.challengeId);
          if (alreadyCompleted) {
            this.isCompleted = true;
            this.error = 'You have already completed this challenge.';
          }
        },
        error: () => {
          console.error('Error checking completion status');
        }
      });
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
    if (this.isCompleted) {
      this.error = 'You have already completed this challenge.';
      return;
    }
    
    this.isActivating = true;
    this.error = '';
    
    this.geolocationService.getCurrentPosition()
      .pipe(
        takeUntil(this.destroy$),
        switchMap((position) => {
          // Calculate and log the distance for debugging
          if (this.challenge) {
            const distance = this.geolocationService.calculateDistance(
              position.latitude,
              position.longitude,
              this.challenge.latitude,
              this.challenge.longitude
            );
            console.log('🗺️ Distance Debug:', {
              yourPosition: `${position.latitude}, ${position.longitude}`,
              encounterPosition: `${this.challenge.latitude}, ${this.challenge.longitude}`,
              calculatedDistance: `${distance.toFixed(2)}m`,
              accuracy: `${position.accuracy.toFixed(2)}m`,
              requiredRadius: `${this.socialEncounter?.radiusMeters || 50}m`
            });
          }
          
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
            // Check if already completed (when 2nd person joins)
            if (response.isCompleted) {
              console.log('🎉 ENCOUNTER COMPLETED ON ACTIVATION!', response);
              this.isCompleted = true;
              this.isActive = false;
              // Use xpAwarded from response, or fallback to challenge.xp
              this.xpAwarded = response.xpAwarded || this.challenge?.xp || 0;
              this.successMessage = 'Congratulations! Encounter completed!';
              
              // Update leaderboard with earned XP
              this.updateLeaderboard(this.xpAwarded);
              return; // Don't start heartbeat if already completed
            }
            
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
    console.log('🔄 Heartbeat Response:', {
      currentActiveCount: response.currentActiveCount,
      requiredPeople: response.requiredPeople,
      isCompleted: response.isCompleted,
      stillInRadius: response.stillInRadius
    });
    
    this.currentActiveCount = response.currentActiveCount;
    this.requiredPeople = response.requiredPeople;
    this.stillInRadius = response.stillInRadius;
    
    if (response.isCompleted) {
      // Encounter completed! 🎉
      console.log('🎉 ENCOUNTER COMPLETED! XP:', response.xpAwarded);
      this.isCompleted = true;
      this.isActive = false; // Stop showing active session UI
      // Use xpAwarded from response, or fallback to challenge.xp
      this.xpAwarded = response.xpAwarded || this.challenge?.xp || 0;
      this.stopHeartbeat();
      this.successMessage = 'Congratulations! Encounter completed!';
      
      // Update leaderboard with earned XP
      this.updateLeaderboard(this.xpAwarded);
      
      // Navigate back after 3 seconds to show completion
      setTimeout(() => {
        this.router.navigate(['/all-encounters'], {
          state: { encounterCompleted: true }
        });
      }, 3000);
    } else if (!response.stillInRadius) {
      // Left the radius - but first check if encounter was completed in the meantime
      this.stopHeartbeat();
      this.checkCompletionAndUpdateLeaderboard();
    } else {
      this.successMessage = response.message || `${this.currentActiveCount}/${this.requiredPeople} people present`;
    }
  }

  private checkCompletionAndUpdateLeaderboard(): void {
    console.log('🔍 Checking if encounter was completed...');
    this.encountersService.getCompletedEncounters()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (completed: EncounterCompletion[]) => {
          const completionRecord = completed.find((c: EncounterCompletion) => c.challengeId === this.challengeId);
          if (completionRecord) {
            // Encounter WAS completed! Update leaderboard
            console.log('✅ Encounter was completed! XP awarded:', completionRecord.xpAwarded);
            this.isCompleted = true;
            this.isActive = false;
            this.xpAwarded = completionRecord.xpAwarded || this.challenge?.xp || 0;
            this.successMessage = 'Congratulations! Encounter completed!';
            
            // Update leaderboard
            this.updateLeaderboard(this.xpAwarded);
            
            // Navigate back after 3 seconds
            setTimeout(() => {
              this.router.navigate(['/all-encounters'], {
                state: { encounterCompleted: true }
              });
            }, 3000);
          } else {
            // Not completed, show left radius error
            this.error = 'You left the encounter radius.';
            this.isActive = false;
          }
        },
        error: () => {
          this.error = 'You left the encounter radius.';
          this.isActive = false;
        }
      });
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
            this.router.navigate(['/all-encounters'], {
              state: { encounterCompleted: false }
            });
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
    this.router.navigate(['/all-encounters']);
  }

  goBack(): void {
    this.router.navigate(['/all-encounters'], { 
      state: { encounterCompleted: this.isCompleted } 
    });
  }

  private updateLeaderboard(xpAwarded: number): void {
    console.log('📊 Completing encounter to update leaderboard, XP:', xpAwarded);
    
    // Get current position and call completeEncounter to properly update leaderboard
    this.geolocationService.getCurrentPosition()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (position) => {
          const request: EncounterCompletionRequest = {
            challengeId: this.challengeId,
            currentLatitude: position.latitude,
            currentLongitude: position.longitude
          };
          
          this.encountersService.completeEncounter(request)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (response) => {
                console.log('✅ Encounter completed and leaderboard updated:', response);
                if (response.leveledUp) {
                  this.successMessage += ` 🎉 You leveled up to Level ${response.newLevel}!`;
                }
              },
              error: (err) => {
                // If already completed, that's fine - just log it
                console.log('ℹ️ Complete encounter response:', err);
              }
            });
        },
        error: (err) => {
          console.error('❌ Failed to get position for leaderboard update:', err);
        }
      });
  }
}