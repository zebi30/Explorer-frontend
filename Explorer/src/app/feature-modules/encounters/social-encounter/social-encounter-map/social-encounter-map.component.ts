import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { EncountersService } from '../../encounters.service';
import { SocialEncounterService } from '../social-encounter.service';
import { GeolocationService } from '../geolocation.service';
import { ChallengeDto } from '../../challenge.model';
import { SocialEncounterDto } from '../social-encounter.model';
import { QuizEncounterDto, QuizSubmissionDto, QuizResultDto } from '../../model/quiz-encounter.model';
import { Subject, interval } from 'rxjs';
import { takeUntil, exhaustMap } from 'rxjs/operators';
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
  
  // Quiz modal state
  showQuizModal = false;
  quizData?: QuizEncounterDto;
  safeAudioUrl?: SafeUrl | null = null; // Cached safe URL to prevent re-rendering
  selectedAnswers: number[][] = []; // Array of arrays - multiple answers per question
  quizSubmitted = false;
  quizResult?: QuizResultDto;
  quizLoading = false;
  quizError: string | null = null;
  currentQuestionIndex = 0; // For pagination
  failedQuizChallengeIds: number[] = []; // Track failed quiz attempts for retry
  
  // Rules modal state
  showRulesModal = false;
  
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
    private router: Router,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    // Check if returning from completed encounter
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras?.state || window.history.state;
    
    this.loadCurrentPosition();
    
    // Load completed challenges first, then load encounters
    this.loadCompletedChallengesAndEncounters();
    
    // Reload if coming back from completed encounter
    if (state?.encounterCompleted) {
      console.log('🔄 Reloading completed challenges after encounter completion');
      setTimeout(() => {
        this.loadCompletedChallengesAndEncounters();
      }, 1000); // Wait for backend to save completion
    }
  }
  
  loadCompletedChallengesAndEncounters(): void {
    this.encountersService.getCompletedEncounters()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (completions) => {
          this.completedChallengeIds = completions.map(c => c.challengeId);
          console.log('MAP - Completed encounters from backend:', completions);
          console.log('MAP - Completed challenge IDs:', this.completedChallengeIds);
          // Now load encounters with the correct completion status
          this.loadAllEncounters();
        },
        error: (err) => {
          console.error('Error loading completed challenges:', err);
          // Still load encounters even if completed fetch fails
          this.loadAllEncounters();
        }
      });
  }
  
  ngAfterViewInit(): void {
    setTimeout(() => this.updateMapMarkers(), 500);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCompletedChallenges(): void {
    // This method now just refreshes completed status and updates markers
    console.log('🔍 Loading completed challenges from backend...');
    this.encountersService.getCompletedEncounters()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (completions) => {
          console.log('⚠️⚠️⚠️ BACKEND RESPONSE - Completed encounters:', completions);
          this.completedChallengeIds = completions.map(c => c.challengeId);
          console.log('MAP - Refreshed completed encounters:', completions);
          console.log('MAP - Completed challenge IDs:', this.completedChallengeIds);
          this.updateMarkerCompletionStatus();
          this.updateMapMarkers();
          
          // After loading regular completions, check Quiz completions individually
          this.checkQuizCompletions();
        },
        error: (err) => {
          console.error('Error loading completed challenges:', err);
        }
      });
  }

  checkQuizCompletions(): void {
    const quizMarkers = this.markers.filter(m => m.challenge.type === 'Quiz');
    
    quizMarkers.forEach(marker => {
      if (marker.challenge.id) {
        this.encountersService.hasCompletedQuiz(marker.challenge.id)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (isCompleted) => {
              if (isCompleted) {
                console.log(`🎯 Quiz ${marker.challenge.id} is completed`);
                marker.isCompleted = true;
                if (!this.completedChallengeIds.includes(marker.challenge.id!)) {
                  this.completedChallengeIds.push(marker.challenge.id!);
                }
              }
            },
            error: (err) => {
              console.error(`Error checking Quiz ${marker.challenge.id} completion:`, err);
            }
          });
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
          
          // After all markers are loaded, check quiz completions
          setTimeout(() => {
            this.checkQuizCompletions();
          }, 500);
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
    } else if (marker.challenge.type === 'Quiz') {
      // For Quiz encounters, show quiz modal
      this.modalChallenge = marker;
      this.loadQuizData(marker.challenge.id!);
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
      .pipe(
        takeUntil(this.destroy$),
        exhaustMap(() => {
          if (!this.simulatedPosition || !this.hiddenLocationAttempt?.id) {
            return [];
          }
          
          return this.encountersService.updateHiddenLocationProgress({
            attemptId: this.hiddenLocationAttempt.id,
            userLatitude: this.simulatedPosition.latitude,
            userLongitude: this.simulatedPosition.longitude
          });
        })
      )
      .subscribe({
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
          // If attempt is already completed, stop polling and mark as completed
          if (err.status === 400 && err.error?.message?.includes('already completed')) {
            console.log('Attempt already completed, stopping polling');
            this.onHiddenLocationCompleted();
          }
        }
      });
  }
  
  onHiddenLocationCompleted(): void {
    this.hiddenLocationCompleted = true;
    
    // Reload completed challenges from backend to get the latest status
    this.loadCompletedChallenges();
    
    setTimeout(() => {
      this.closeHiddenLocationModal();
      // Reload again after closing to ensure UI is updated
      this.loadCompletedChallenges();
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

  closeQuizModal(): void {
    this.showQuizModal = false;
    this.modalChallenge = undefined;
    this.quizData = undefined;
    this.safeAudioUrl = null; // Clear cached URL
    this.selectedAnswers = [];
    this.quizSubmitted = false;
    this.quizResult = undefined;
    this.quizError = null;
    this.currentQuestionIndex = 0;
  }

  nextQuestion(): void {
    if (this.quizData && this.currentQuestionIndex < this.quizData.questions.length - 1) {
      this.currentQuestionIndex++;
    }
  }

  previousQuestion(): void {
    if (this.currentQuestionIndex > 0) {
      this.currentQuestionIndex--;
    }
  }

  getCurrentQuestion(): any {
    return this.quizData?.questions[this.currentQuestionIndex];
  }

  hasAnswersForQuestion(questionIndex: number): boolean {
    return this.selectedAnswers[questionIndex]?.length > 0 || false;
  }

  loadQuizData(challengeId: number): void {
    this.quizLoading = true;
    this.quizError = null;
    this.quizSubmitted = false; // Reset submitted state
    this.quizResult = undefined; // Clear previous result
    this.currentQuestionIndex = 0; // Reset to first question
    
    // Check if this quiz was previously failed - allow retry
    const wasFailed = this.failedQuizChallengeIds.includes(challengeId);
    if (wasFailed) {
      console.log('🔄 Quiz was previously failed - allowing retry for challenge:', challengeId);
      this.loadQuizContent(challengeId);
      return;
    }
    
    // Check if quiz is already completed successfully via backend
    this.encountersService.hasCompletedQuiz(challengeId).subscribe({
      next: (isCompleted) => {
        if (isCompleted) {
          console.log('⚠️ Quiz already completed for challenge:', challengeId);
          // Don't show modal, just mark as completed
          if (!this.completedChallengeIds.includes(challengeId)) {
            this.completedChallengeIds.push(challengeId);
          }
          // Update marker status
          const marker = this.markers.find(m => m.challenge.id === challengeId);
          if (marker) {
            marker.isCompleted = true;
          }
          this.quizLoading = false;
          return;
        }
        
        // Quiz not completed, load it
        this.loadQuizContent(challengeId);
      },
      error: (err) => {
        console.error('Error checking quiz completion:', err);
        // If check fails, try to load quiz anyway
        this.loadQuizContent(challengeId);
      }
    });
  }

  private loadQuizContent(challengeId: number): void {
    this.encountersService.getQuizByChallenge(challengeId).subscribe({
      next: (quiz: any) => {
        if (!quiz || !quiz.questions || quiz.questions.length === 0) {
          this.quizError = 'Quiz has no questions configured';
          this.quizLoading = false;
          this.showQuizModal = true;
          return;
        }
        
        // Map backend format to frontend format
        const mappedQuiz = {
          ...quiz,
          audioPath: quiz.audioStoryPath 
            ? `https://localhost:44333${quiz.audioStoryPath}` 
            : (quiz.audioPath ? `https://localhost:44333${quiz.audioPath}` : undefined),
          questions: quiz.questions.map((q: any) => ({
            ...q,
            questionText: q.text || q.questionText || 'Question text missing' // Backend uses 'text'
          }))
        };
        
        console.log('✅ Quiz loaded:', mappedQuiz);
        console.log('🎵 Audio URL:', mappedQuiz.audioPath);        console.log('🎵 Audio file type:', mappedQuiz.audioPath?.split('.').pop());        this.quizData = mappedQuiz;
        // Cache safe audio URL once to prevent re-rendering loop
        this.safeAudioUrl = mappedQuiz.audioPath ? this.sanitizer.bypassSecurityTrustUrl(mappedQuiz.audioPath) : null;
        this.selectedAnswers = mappedQuiz.questions.map(() => []); // Empty array for each question
        this.showQuizModal = true;
        this.quizLoading = false;
      },
      error: (err) => {
        console.error('Error loading quiz:', err);
        
        if (err.status === 404) {
          this.quizError = 'Quiz not found. The author needs to create quiz content for this challenge first.';
        } else if (err.status === 400 && err.error?.message?.includes('already completed')) {
          this.quizError = 'You have already completed this quiz! You can only take it once.';
        } else {
          this.quizError = 'Failed to load quiz data. Please try again later.';
        }
        
        this.quizLoading = false;
        this.showQuizModal = true;
      }
    });
  }

  selectAnswer(questionIndex: number, answerIndex: number): void {
    if (!this.quizSubmitted) {
      const selected = this.selectedAnswers[questionIndex];
      const index = selected.indexOf(answerIndex);
      
      if (index > -1) {
        // Already selected, remove it (uncheck)
        selected.splice(index, 1);
      } else {
        // Not selected, add it (check)
        selected.push(answerIndex);
      }
    }
  }

  isAnswerSelected(questionIndex: number, answerIndex: number): boolean {
    return this.selectedAnswers[questionIndex]?.includes(answerIndex) || false;
  }

  hasAllQuestionsAnswered(): boolean {
    return this.selectedAnswers.every(answers => answers && answers.length > 0);
  }

  submitQuiz(): void {
    if (!this.modalChallenge?.challenge.id || !this.quizData) return;
    
    // Validate all questions have at least one answer
    if (!this.hasAllQuestionsAnswered()) {
      this.quizError = 'Please answer all questions before submitting';
      return;
    }

    this.quizLoading = true;
    this.quizError = null;

    const submission: QuizSubmissionDto = {
      challengeId: this.modalChallenge.challenge.id,
      answers: this.quizData!.questions.map((question: any, index: number) => ({
        questionId: question.id,
        selectedOptionIndexes: this.selectedAnswers[index] || []
      }))
    };

    console.log('📤 Submitting quiz:', JSON.stringify(submission, null, 2));

    this.encountersService.submitQuiz(submission).subscribe({
      next: (result) => {
        console.log('✅ Quiz result from backend:', result);
        console.log('📊 Detailed result:', {
          isSuccessful: result.isSuccessful,
          correctAnswersCount: result.correctAnswersCount,
          totalQuestionsCount: result.totalQuestionsCount,
          xpAwarded: result.xpAwarded
        });
        
        this.quizResult = result;
        this.quizSubmitted = true;
        this.quizLoading = false;
        
        console.log('✅ Quiz completed, XP awarded:', result.xpAwarded);
        console.log('📊 Result details:', {
          isSuccessful: result.isSuccessful,
          correctAnswers: result.correctAnswersCount,
          totalQuestions: result.totalQuestionsCount
        });
        
        // If quiz passed, claim XP using completeEncounter
        if (result.isSuccessful && this.modalChallenge?.challenge.id && this.simulatedPosition) {
          console.log('🎯 Claiming XP for Quiz completion...');
          
          // Remove from failed list if it was there
          const failedIndex = this.failedQuizChallengeIds.indexOf(this.modalChallenge.challenge.id);
          if (failedIndex > -1) {
            this.failedQuizChallengeIds.splice(failedIndex, 1);
            console.log('✅ Removed from failed list after successful completion');
          }
          
          const completionRequest = {
            challengeId: this.modalChallenge.challenge.id,
            currentLatitude: this.simulatedPosition.latitude,
            currentLongitude: this.simulatedPosition.longitude
          };
          
          this.encountersService.completeEncounter(completionRequest).subscribe({
            next: (completionResponse) => {
              console.log('✅ XP claimed successfully:', completionResponse);
              
              setTimeout(() => {
                this.completedChallengeIds.push(this.modalChallenge!.challenge.id!);
                this.closeQuizModal();
                
                // Reload page to show updated XP and completed status
                window.location.reload();
              }, 3000);
            },
            error: (err) => {
              console.error('❌ Failed to claim XP:', err);
              // Still mark as completed even if XP claim fails
              setTimeout(() => {
                this.completedChallengeIds.push(this.modalChallenge!.challenge.id!);
                this.closeQuizModal();
                
                // Reload page
                window.location.reload();
              }, 3000);
            }
          });
        } else if (!result.isSuccessful) {
          // Quiz failed - don't mark as completed, allow retry
          console.log('❌ Quiz failed - user can retry');
          
          // Track this as a failed attempt to bypass backend's "completed" check
          if (this.modalChallenge?.challenge.id && !this.failedQuizChallengeIds.includes(this.modalChallenge.challenge.id)) {
            this.failedQuizChallengeIds.push(this.modalChallenge.challenge.id);
            console.log('📝 Marked quiz as failed for retry. Failed IDs:', this.failedQuizChallengeIds);
          }
          
          setTimeout(() => {
            this.closeQuizModal();
            // Don't add to completedChallengeIds - allow retry
            // Don't reload page - let user try again
          }, 3000);
        }
      },
      error: (err) => {
        console.error('Error submitting quiz:', err);
        this.quizError = err.error?.message || 'Failed to submit quiz. Please try again.';
        this.quizLoading = false;
        this.quizSubmitted = false; // Allow retry
        
        // Show error for 5 seconds then allow user to retry
        setTimeout(() => {
          this.quizError = null;
        }, 5000);
      }
    });
  }

  onAudioError(event: any): void {
    console.error('🔴 Audio error:', event);
    console.error('Audio src:', event.target?.src);
    console.error('Audio error code:', event.target?.error?.code);
    console.error('Audio error message:', event.target?.error?.message);
  }

  onAudioLoadStart(event: any): void {
    console.log('⏳ Audio loading started:', event.target?.src);
  }

  onAudioCanPlay(event: any): void {
    console.log('✅ Audio can play:', event.target?.src);
  }
}
