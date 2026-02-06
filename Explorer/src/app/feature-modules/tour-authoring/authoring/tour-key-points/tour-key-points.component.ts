import { Component, Input, OnInit, ViewChild, AfterViewInit, ElementRef } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { KeyPoint } from '../model/key-point.model';
import { TourAuthoringService } from '../../tour-authoring.service';
import { ActivatedRoute } from '@angular/router';
import { MapComponent } from 'src/app/shared/map/map.component'; 
import { TravelType, TourStatus } from '../model/tour.model';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { PublicEntityRequestService } from '../../public-entity-request.service';
import { EntityType } from '../../model/public-entity-request.model';
import { ChallengeDto } from 'src/app/feature-modules/encounters/challenge.model';
import { EncountersService } from 'src/app/feature-modules/encounters/encounters.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { resolveImageUrl } from 'src/app/shared/utils/image-utils';

@Component({
  selector: 'xp-tour-key-points',
  templateUrl: './tour-key-points.component.html',
  styleUrls: ['./tour-key-points.component.css']
})
export class TourKeyPointsComponent implements OnInit, AfterViewInit {
  @Input() tourId!: number;
  @Input() tourStatus?: TourStatus;
  keyPoints: KeyPoint[] = [];
  tourDistance: number = 0;
  tourDurations: { travelType: number | string, minutes: number }[] = [];
  carDurationMinutes: number | null = null;
  private shouldSyncToBackend: boolean = false;

  currentImagePreview: SafeUrl | null = null;
  
  // Public key points functionality
  activeTab: 'all' | 'public' = 'all';
  publicKeyPoints: any[] = [];
  loadingPublicKeyPoints: boolean = false;

  // Challenge count tracking
  challengeCountMap: Map<number, number> = new Map();

  // Challenge creation functionality
  selectedKeyPointForChallenge: KeyPoint | null = null;
  isChallengeFormVisible: boolean = false;
  challengeImagePreview: SafeUrl | null = null;
  
  // Challenge list/edit functionality
  isChallengeListVisible: boolean = false;
  selectedKeyPointChallenges: ChallengeDto[] = [];
  editingChallenge: ChallengeDto | null = null;
  selectedChallengeFile: File | null = null;
  currentUserId: number = 0;

  // Quiz-specific properties
  quizAudioFile: File | null = null;
  String = String; // Expose String to template

  challengeForm = new FormGroup({
    title: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    xp: new FormControl(100, [Validators.required, Validators.min(1)]),
    type: new FormControl<'Social' | 'Location' | 'Misc' | 'Quiz'>('Location', [Validators.required]),
    isRequiredForSecret: new FormControl(false, [Validators.required]),
    activationRadiusMeters: new FormControl(50, [Validators.min(1)]), // Validators added dynamically
    requiredNumberOfPeople: new FormControl(3, [Validators.min(1)]),  // Validators added dynamically
    socialRadiusMeters: new FormControl(100, [Validators.min(1)]),    // Validators added dynamically
    minimumCorrectAnswers: new FormControl(1, [Validators.min(1)]),
    quizQuestions: new FormArray([])
  });

  @ViewChild(MapComponent) mapComponent!: MapComponent;
  @ViewChild('challengeImageInput') challengeImageInput!: ElementRef<HTMLInputElement>;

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
    private publicEntityRequestService: PublicEntityRequestService,
    private encountersService: EncountersService,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    this.authService.user$.subscribe(user => {
      this.currentUserId = user.id;
    });
  }

  ngOnInit(): void {
    this.loadKeyPoints();
    this.loadPublicKeyPoints();
    
    // Setup dynamic validators based on challenge type
    this.challengeForm.get('type')?.valueChanges.subscribe(type => {
      this.updateChallengeFormValidators(type);
      
      // Open Quiz modal when Quiz type is selected
      if (type === 'Quiz') {
        this.openQuizModal();
      }
    });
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
        if (this.keyPoints.length > 0 && this.mapComponent && this.mapComponent.map) {
            this.shouldSyncToBackend = false; 
            this.mapComponent.setWaypoints(this.keyPoints);
        }
    }, 500); // Povećan timeout da mapa bude potpuno spremna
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

      if(this.mapComponent && this.mapComponent.map && this.keyPoints.length > 0) {
        this.shouldSyncToBackend = false;
        this.mapComponent.setWaypoints(this.keyPoints);
      }

      // Učitaj broj izazova za svaku ključnu tačku
      this.loadChallengeCountsForKeyPoints();
    });
  }

  loadChallengeCountsForKeyPoints(): void {
    this.keyPoints.forEach(kp => {
      if (kp.id) {
        this.encountersService.getKeyPointChallenges(kp.id).subscribe({
          next: (challenges: ChallengeDto[]) => {
            this.challengeCountMap.set(kp.id!, challenges ? challenges.length : 0);
          },
          error: () => {
            this.challengeCountMap.set(kp.id!, 0);
          }
        });
      }
    });
  }

  getChallengeCount(keyPointId: number | undefined): number {
    if (!keyPointId) return 0;
    return this.challengeCountMap.get(keyPointId) || 0;
  }
  
  // View challenges for a key point
  viewChallenges(keyPoint: KeyPoint): void {
    if (!keyPoint.id) return;
    
    this.selectedKeyPointForChallenge = keyPoint;
    this.encountersService.getKeyPointChallenges(keyPoint.id).subscribe({
      next: (challenges) => {
        this.selectedKeyPointChallenges = challenges || [];
        this.isChallengeListVisible = true;
      },
      error: (err) => {
        console.error('Error loading challenges', err);
        alert('Failed to load challenges');
      }
    });
  }
  
  closeChallengeList(): void {
    this.isChallengeListVisible = false;
    this.selectedKeyPointChallenges = [];
    this.editingChallenge = null;
  }
  
  // Edit challenge
  editChallenge(challenge: ChallengeDto): void {
    console.log('=== EDITING CHALLENGE ===');
    console.log('Challenge:', challenge);
    console.log('imagePath:', challenge.imagePath);
    
    this.editingChallenge = challenge;
    this.challengeForm.patchValue({
      title: challenge.title,
      description: challenge.description,
      xp: challenge.xp,
      type: challenge.type as any,
      isRequiredForSecret: challenge.isRequiredForSecret,
      activationRadiusMeters: challenge.activationRadiusMeters || 50,
      requiredNumberOfPeople: (challenge as any).requiredNumberOfPeople || 3,
      socialRadiusMeters: (challenge as any).socialRadiusMeters || 100
    });
    
    // Don't set challengeImagePreview here - let HTML show editingChallenge.imagePath directly
    this.challengeImagePreview = null;
    
    this.isChallengeListVisible = false;
    this.isChallengeFormVisible = true;
  }
  
  // Delete challenge
  deleteChallenge(challenge: ChallengeDto): void {
    if (!challenge.id) return;
    
    const confirmed = confirm(`Are you sure you want to delete challenge "${challenge.title}"?`);
    if (!confirmed) return;
    
    this.encountersService.deleteByAuthor(challenge.id).subscribe({
      next: () => {
        alert('Challenge deleted successfully');
        // Reload challenges
        if (this.selectedKeyPointForChallenge?.id) {
          this.viewChallenges(this.selectedKeyPointForChallenge);
          this.loadChallengeCountsForKeyPoints();
        }
      },
      error: (err) => {
        console.error('Error deleting challenge', err);
        alert('Failed to delete challenge');
      }
    });
  }

  canEditChallenge(challenge: ChallengeDto): boolean {
    return challenge.creatorId === this.currentUserId;
  }

  getFullImageUrl(imagePath: string | undefined): string {
    if (!imagePath) return '';
    if (imagePath.startsWith('http')) return imagePath;
    // Remove leading slash if present and add apiRoot
    const path = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
    return `https://localhost:44333/${path}`;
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
    
    // Dodaj privremeni marker na kliknutu lokaciju
    if (this.mapComponent) {
      this.mapComponent.addTemporaryMarker(event.lat, event.lng);
    }
  }

  cancelKeyPointForm(): void {
    this.isFormVisible = false;
    this.keyPointForm.reset();
    this.currentImagePreview = null;
    
    // Ukloni privremeni marker kada se otkaže
    if (this.mapComponent) {
      this.mapComponent.removeTemporaryMarker();
    }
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
          this.mapComponent.removeTemporaryMarker(); // Ukloni privremeni marker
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

  switchTab(tab: 'all' | 'public'): void {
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
        const resolved = resolveImageUrl(imagePath, '');
        this.currentImagePreview = resolved ? this.sanitizer.bypassSecurityTrustUrl(resolved) : null;
      },
      error: (err: any) => console.error('Upload failed', err)
    });
  }

  removeKeyPointImage(): void {
    this.currentImagePreview = null;
    this.keyPointForm.patchValue({ imagePath: '' });
    // Reset the file input
    const fileInput = document.querySelector('#fileInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  getImagePath(path: string): SafeUrl {
    if (!path) return '';
    const resolved = resolveImageUrl(path, '');
    return this.sanitizer.bypassSecurityTrustUrl(resolved);
  }

  // Challenge Creation Methods
  openChallengeForm(keyPoint: KeyPoint): void {
    // Check if tour is published
    if (this.tourStatus !== TourStatus.Confirmed) {
      alert('⚠️ You must publish the tour before adding challenges. Challenges will only be visible to tourists after the tour is published.');
      return;
    }
    
    this.selectedKeyPointForChallenge = keyPoint;
    console.log('Selected KeyPoint for challenge:', keyPoint);
    console.log('Longitude:', keyPoint.longitude, 'Type:', typeof keyPoint.longitude);
    console.log('Latitude:', keyPoint.latitude, 'Type:', typeof keyPoint.latitude);
    this.isChallengeFormVisible = true;
    this.challengeForm.reset({
      title: '',
      description: '',
      xp: 100,
      type: 'Location',
      isRequiredForSecret: false,
      activationRadiusMeters: 50,
      requiredNumberOfPeople: 3,
      socialRadiusMeters: 100
    });
    this.challengeImagePreview = null;
    // Update validators for initial type
    this.updateChallengeFormValidators('Location');
  }

  updateChallengeFormValidators(type: 'Social' | 'Location' | 'Misc' | 'Quiz' | null): void {
    const activationRadiusControl = this.challengeForm.get('activationRadiusMeters');
    const requiredPeopleControl = this.challengeForm.get('requiredNumberOfPeople');
    const socialRadiusControl = this.challengeForm.get('socialRadiusMeters');

    // Clear all validators first
    activationRadiusControl?.clearValidators();
    requiredPeopleControl?.clearValidators();
    socialRadiusControl?.clearValidators();

    if (type === 'Location') {
      // Hidden Location challenges require activation radius
      activationRadiusControl?.setValidators([Validators.required, Validators.min(1)]);
    } else if (type === 'Social') {
      // Social challenges require people count and social radius
      requiredPeopleControl?.setValidators([Validators.required, Validators.min(1)]);
      socialRadiusControl?.setValidators([Validators.required, Validators.min(1)]);
    }
    // Misc and Quiz types don't require any radius fields

    // Update validity
    activationRadiusControl?.updateValueAndValidity();
    requiredPeopleControl?.updateValueAndValidity();
    socialRadiusControl?.updateValueAndValidity();
  }

  closeChallengeForm(): void {
    this.isChallengeFormVisible = false;
    this.selectedKeyPointForChallenge = null;
    this.challengeForm.reset();
    this.challengeImagePreview = null;
    this.editingChallenge = null;
    this.selectedChallengeFile = null;
  }

  onChallengeImageSelected(event: any): void {
    const file: File = event.target.files[0];
    if (!file) return;

    // Create preview
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.challengeImagePreview = this.sanitizer.bypassSecurityTrustUrl(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  removeChallengeImage(): void {
    this.challengeImagePreview = null;
    this.selectedChallengeFile = null;
    if (this.editingChallenge) {
      this.editingChallenge.imagePath = '';
    }
    // Reset the file input
    const fileInput = document.querySelector('input[type="file"][accept="image/*"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  createChallenge(): void {
    if (this.challengeForm.invalid || !this.selectedKeyPointForChallenge || !this.selectedKeyPointForChallenge.id) {
      alert('Please fill all required fields');
      return;
    }
    
    // If editing, use update path
    if (this.editingChallenge && this.editingChallenge.id) {
      this.updateChallenge();
      return;
    }

    console.log('=== CREATING CHALLENGE ===');
    console.log('Selected KeyPoint:', this.selectedKeyPointForChallenge);
    console.log('Raw longitude:', this.selectedKeyPointForChallenge.longitude);
    console.log('Raw latitude:', this.selectedKeyPointForChallenge.latitude);

    // Validate coordinates
    const longitude = Number(this.selectedKeyPointForChallenge.longitude);
    const latitude = Number(this.selectedKeyPointForChallenge.latitude);

    console.log('Converted longitude:', longitude, 'isNaN:', isNaN(longitude));
    console.log('Converted latitude:', latitude, 'isNaN:', isNaN(latitude));

    if (isNaN(longitude) || isNaN(latitude)) {
      alert('Invalid coordinates from key point');
      console.error('Invalid coordinates:', { longitude, latitude, keyPoint: this.selectedKeyPointForChallenge });
      return;
    }

    // Validate range
    if (longitude < -180 || longitude > 180) {
      alert(`Invalid longitude: ${longitude}. Must be between -180 and 180`);
      return;
    }

    if (latitude < -90 || latitude > 90) {
      alert(`Invalid latitude: ${latitude}. Must be between -90 and 90`);
      return;
    }

    // Validate image for Location challenges
    if (this.challengeForm.value.type === 'Location') {
      console.log('Validating Location challenge image...');
      console.log('challengeImageInput exists:', !!this.challengeImageInput);
      console.log('nativeElement exists:', !!this.challengeImageInput?.nativeElement);
      console.log('files:', this.challengeImageInput?.nativeElement?.files);
      console.log('files.length:', this.challengeImageInput?.nativeElement?.files?.length);
      
      const hasImage = this.challengeImageInput?.nativeElement.files && 
                       this.challengeImageInput.nativeElement.files.length > 0;
      if (!hasImage) {
        alert('Image is required for Hidden Location challenges.');
        console.error('Validation failed: No image selected for Location challenge');
        return;
      }
      console.log('✓ Image validation passed');
    }

    const formData = new FormData();
    // Backend očekuje različite konvencije:
    // - Challenge basic fields: PascalCase (Title, Description, Xp, Type...)
    // - Social encounter fields: camelCase (requiredPeople, socialRadiusMeters)
    formData.append('title', this.challengeForm.value.title || '');
    formData.append('description', this.challengeForm.value.description || '');
    formData.append('xp', String(this.challengeForm.value.xp || 100));
    formData.append('type', this.challengeForm.value.type || 'Location');
    formData.append('isRequiredForSecret', String(this.challengeForm.value.isRequiredForSecret || false));
    formData.append('activationRadiusMeters', String(this.challengeForm.value.activationRadiusMeters || 50));
    
    // Dodaj requiredPeople i socialRadiusMeters za Social encounters (camelCase)
    if (this.challengeForm.value.type === 'Social') {
      formData.append('requiredPeople', String(this.challengeForm.value.requiredNumberOfPeople || 3));
      formData.append('socialRadiusMeters', String(this.challengeForm.value.socialRadiusMeters || 100));
    }
    
    // Probamo sve moguće formate koordinata
    // 1. Sa kulturnim invarijantnim formatom (tačka kao decimalni separator)
    const longStr = longitude.toString().replace(',', '.');
    const latStr = latitude.toString().replace(',', '.');
    
    formData.append('longitude', longStr);
    formData.append('latitude', latStr);

    // Add image only for Location (Hidden Location) challenges
    if (this.challengeForm.value.type === 'Location' && this.challengeImageInput?.nativeElement.files && this.challengeImageInput.nativeElement.files.length > 0) {
      formData.append('image', this.challengeImageInput.nativeElement.files[0]);
    }

    // Debug log - print all FormData entries
    console.log('=== FormData Contents ===');
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });
    console.log('========================');
    console.log('Challenge Type:', this.challengeForm.value.type);
    console.log('Required for Secret:', this.challengeForm.value.isRequiredForSecret);
    if (this.challengeForm.value.type === 'Social') {
      console.log('⚠️ SOCIAL CHALLENGE - RequiredNumberOfPeople:', this.challengeForm.value.requiredNumberOfPeople);
    }

    console.log('About to send request to KeyPoint ID:', this.selectedKeyPointForChallenge.id);

    this.service.createKeyPointChallenge(this.selectedKeyPointForChallenge.id, formData).subscribe({
      next: (challenge: ChallengeDto) => {
        console.log('✅ Challenge created successfully:', challenge);
        
        // If Quiz type, create Quiz content
        if (this.challengeForm.value.type === 'Quiz' && challenge.id) {
          this.createQuizContent(challenge.id);
        } else {
          alert(`Challenge "${challenge.title}" created successfully for ${this.selectedKeyPointForChallenge?.name}!`);
          
          // Ažuriraj broj izazova za ovu ključnu tačku
          if (this.selectedKeyPointForChallenge && this.selectedKeyPointForChallenge.id) {
            const currentCount = this.challengeCountMap.get(this.selectedKeyPointForChallenge.id) || 0;
            this.challengeCountMap.set(this.selectedKeyPointForChallenge.id, currentCount + 1);
          }
          
          this.closeChallengeForm();
        }
      },
      error: (err: any) => {
        console.error('❌ Failed to create challenge');
        console.error('Full error object:', err);
        console.error('Error status:', err.status);
        console.error('Error message:', err.message);
        console.error('Error error:', err.error);
        
        let errorMessage = 'Failed to create challenge. Please try again.';
        
        if (err.error) {
          if (typeof err.error === 'string') {
            errorMessage = err.error;
          } else if (err.error.message) {
            errorMessage = err.error.message;
          } else if (err.error.detail) {
            errorMessage = err.error.detail;
          } else if (err.error.title) {
            errorMessage = err.error.title;
          }
        }
        
        alert(`Error creating challenge:\n${errorMessage}\n\nCheck console for details.`);
      }
    });
  }

  updateChallenge(): void {
    if (!this.editingChallenge || !this.editingChallenge.id) return;
    
    const longitude = Number(this.selectedKeyPointForChallenge?.longitude);
    const latitude = Number(this.selectedKeyPointForChallenge?.latitude);
    
    // Validate image for Location challenges
    if (this.challengeForm.value.type === 'Location') {
      const hasNewImage = this.selectedChallengeFile || 
                          (this.challengeImageInput?.nativeElement.files && 
                           this.challengeImageInput.nativeElement.files.length > 0);
      const hasExistingImage = this.editingChallenge.imagePath;
      
      if (!hasNewImage && !hasExistingImage) {
        alert('Image is required for Hidden Location challenges.');
        return;
      }
    }
    
    const formData = new FormData();
    formData.append('title', this.challengeForm.value.title || '');
    formData.append('description', this.challengeForm.value.description || '');
    formData.append('xp', String(this.challengeForm.value.xp || 100));
    formData.append('type', this.challengeForm.value.type || 'Location');
    formData.append('isRequiredForSecret', String(this.challengeForm.value.isRequiredForSecret || false));
    formData.append('activationRadiusMeters', String(this.challengeForm.value.activationRadiusMeters || 50));
    formData.append('status', this.editingChallenge.status || 'Active');
    
    // Preserve creator and keypoint info
    if (this.editingChallenge.creatorId) {
      formData.append('creatorId', String(this.editingChallenge.creatorId));
    }
    if (this.editingChallenge.keyPointId) {
      formData.append('keyPointId', String(this.editingChallenge.keyPointId));
    }
    
    if (this.challengeForm.value.type === 'Social') {
      formData.append('RequiredPeople', String(this.challengeForm.value.requiredNumberOfPeople || 3));
      formData.append('RadiusMeters', String(this.challengeForm.value.socialRadiusMeters || 100));
    }
    
    const longStr = longitude.toString().replace(',', '.');
    const latStr = latitude.toString().replace(',', '.');
    formData.append('longitude', longStr);
    formData.append('latitude', latStr);
    
    if (this.selectedChallengeFile) {
      formData.append('image', this.selectedChallengeFile);
    } else if (this.challengeImageInput?.nativeElement.files && this.challengeImageInput.nativeElement.files.length > 0) {
      formData.append('image', this.challengeImageInput.nativeElement.files[0]);
    }
    
    this.encountersService.updateByAuthorWithImage(this.editingChallenge.id, formData).subscribe({
      next: () => {
        alert('Challenge updated successfully!');
        this.editingChallenge = null;
        this.closeChallengeForm();
        this.loadChallengeCountsForKeyPoints();
      },
      error: (err) => {
        console.error('Error updating challenge', err);
        alert('Failed to update challenge');
      }
    });
  }

  // Quiz-specific methods
  openQuizModal(): void {
    // Initialize quiz form with one question when Quiz is selected
    if (this.quizQuestions.length === 0) {
      this.addQuizQuestion();
    }
  }

  get quizQuestions(): FormArray {
    return this.challengeForm.get('quizQuestions') as FormArray;
  }

  getAnswerOptions(questionIndex: number): FormArray {
    return this.quizQuestions.at(questionIndex).get('answerOptions') as FormArray;
  }

  addQuizQuestion(): void {
    if (this.quizQuestions.length >= 3) return;

    const questionGroup = this.fb.group({
      questionText: ['', Validators.required],
      answerOptions: this.fb.array([
        this.createAnswerOption(),
        this.createAnswerOption(),
        this.createAnswerOption(),
        this.createAnswerOption()
      ])
    });

    this.quizQuestions.push(questionGroup);
  }

  removeQuizQuestion(index: number): void {
    this.quizQuestions.removeAt(index);
    
    // Update minimum correct answers if needed
    const minCorrect = this.challengeForm.get('minimumCorrectAnswers')?.value;
    if (minCorrect && minCorrect > this.quizQuestions.length) {
      this.challengeForm.patchValue({ minimumCorrectAnswers: this.quizQuestions.length });
    }
  }

  createAnswerOption(): FormGroup {
    return this.fb.group({
      text: ['', Validators.required],
      isCorrect: [false]
    });
  }

  onQuizAudioSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.quizAudioFile = file;
    }
  }

  removeQuizAudio(): void {
    this.quizAudioFile = null;
    console.log('🗑️ Quiz audio removed');
  }

  createQuizContent(challengeId: number): void {
    console.log('🎯 Creating Quiz content for challenge ID:', challengeId);
    
    // NEW FORMAT: Send answerOptions as array of objects with text and isCorrect
    // IMPORTANT: isCorrect must be explicit boolean (true/false), NOT null or undefined
    const questions = this.quizQuestions.value.map((q: any) => ({
      text: q.questionText,
      answerOptions: q.answerOptions.map((a: any) => ({
        text: a.text,
        isCorrect: a.isCorrect === true ? true : false  // Explicit boolean conversion
      }))
    }));

    // Validate that all questions have at least one correct answer
    const invalidQuestion = questions.find((q: any) => 
      !q.answerOptions.some((a: any) => a.isCorrect === true)
    );
    if (invalidQuestion) {
      alert('Each question must have at least one correct answer marked!');
      return;
    }

    // Upload audio if exists, otherwise send quiz data directly
    if (this.quizAudioFile) {
      this.uploadQuizAudio(challengeId, questions);
    } else {
      this.sendQuizData(challengeId, questions, null);
    }
  }

  uploadQuizAudio(challengeId: number, questions: any[]): void {
    console.log('📤 Uploading audio file:', this.quizAudioFile!.name);

    this.encountersService.uploadQuizAudio(this.quizAudioFile!, challengeId).subscribe({
      next: (response) => {
        console.log('✅ Audio uploaded successfully:', response.audioPath);
        this.sendQuizData(challengeId, questions, response.audioPath);
      },
      error: (err) => {
        console.error('❌ Failed to upload audio:', err);
        alert('Failed to upload audio file. Creating quiz without audio.');
        this.sendQuizData(challengeId, questions, null);
      }
    });
  }

  sendQuizData(challengeId: number, questions: any[], audioPath: string | null): void {
    const quizDto = {
      challengeId: challengeId,
      minimumCorrectAnswers: this.challengeForm.value.minimumCorrectAnswers || 1,
      audioStoryPath: audioPath,
      questions: questions
    };

    console.log('📤 Sending Quiz DTO:', quizDto);

    this.encountersService.createQuizEncounter(quizDto).subscribe({
      next: (quiz) => {
        console.log('✅ Quiz content created successfully:', quiz);
        alert(`Quiz challenge created successfully for ${this.selectedKeyPointForChallenge?.name}!`);
        
        // Ažuriraj broj izazova
        if (this.selectedKeyPointForChallenge && this.selectedKeyPointForChallenge.id) {
          const currentCount = this.challengeCountMap.get(this.selectedKeyPointForChallenge.id) || 0;
          this.challengeCountMap.set(this.selectedKeyPointForChallenge.id, currentCount + 1);
        }
        
        this.closeChallengeForm();
      },
      error: (err) => {
        console.error('❌ Failed to create Quiz content:', err);
        console.error('❌ Error details:', {
          status: err.status,
          message: err.error,
          traceId: err.traceId
        });
        
        if (err.status === 400) {
          alert('Failed to create Quiz: ' + (err.error?.title || err.error?.message || 'Invalid quiz data. Please check all fields and try again.'));
        } else {
          alert('Challenge created but failed to save Quiz content. Please edit the challenge and try again.');
        }
        
        this.closeChallengeForm();
      }
    });
  }
}
