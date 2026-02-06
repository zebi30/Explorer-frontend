import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TourExecutionService } from '../tour-execution.service';
import { TourExecution, TourExecutionStart, TourExecutionStartResultDto, KeyPointDto, TrackPoint } from '../model/tour-execution.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { EncountersService } from '../../encounters/encounters.service';
import { ChallengeDto } from '../../encounters/challenge.model';
import * as L from 'leaflet';

@Component({
  selector: 'xp-tour-start',
  templateUrl: './tour-start.component.html',
  styleUrls: ['./tour-start.component.css']
})
export class TourStartComponent implements OnInit, AfterViewInit, OnDestroy {
  tourId!: number;
  tourExecution: TourExecution | null = null;
  firstKeyPoint: KeyPointDto | null = null;
  pathToFirstKeyPoint: TrackPoint[] = [];
  
  isLoading = false;
  errorMessage = '';
  user: User | undefined;

  // Position simulator - user clicks on map to set position
  currentPosition: TrackPoint = {
    latitude: 45.2671,
    longitude: 19.8335
  };
  currentAddress: string = 'Loading address...';
  nextKeyPointAddress: string = '';

  private mainMap: L.Map | undefined;
  private currentPositionMarker: L.Marker | undefined;
  private keyPointMarkers: L.Marker[] = [];
  private routingControl: any;

  // Progress Tracking
  private progressCheckInterval: any;
  progressPercentage: number = 0;
  completedKeyPoints: any[] = [];
  showSecretsModal: boolean = false;
  unlockedSecrets: any[] = [];
  
  // Tour started state
  tourStarted: boolean = false;

  // KeyPoint Challenges
  availableChallenges: ChallengeDto[] = [];
  showChallengesNotification: boolean = false;
  currentKeyPointId: number | null = null;
  pendingSecretData: any = null; // Čuva tajnu koja čeka da se otključa
  completedChallengeIds: number[] = []; // IDs of completed challenges
  displayedSecretKeyPointIds: Set<number> = new Set(); // Track which secrets were already displayed
  displayedChallengesModalKeyPointIds: Set<number> = new Set(); // Track which key points already had challenges modal shown
  keyPointsWithPendingChallenges: Set<number> = new Set(); // Track key points with incomplete required challenges
  keyPointChallengesMap: Map<number, ChallengeDto[]> = new Map(); // Čuva challenges za svaku ključnu tačku
  
  private get displayedSecretsStorageKey(): string {
    if (!this.tourExecution || !this.tourExecution.id) {
      return `tour_${this.tourId}_temp_displayed_secrets`;
    }
    return `tour_execution_${this.tourExecution.id}_displayed_secrets`;
  }
  
  private loadDisplayedSecretsFromStorage(): void {
    const stored = localStorage.getItem(this.displayedSecretsStorageKey);
    if (stored) {
      try {
        const ids = JSON.parse(stored);
        this.displayedSecretKeyPointIds = new Set(ids);
      } catch (e) {
        console.error('Error loading displayed secrets from storage', e);
      }
    }
  }
  
  private saveDisplayedSecretsToStorage(): void {
    const ids = Array.from(this.displayedSecretKeyPointIds);
    localStorage.setItem(this.displayedSecretsStorageKey, JSON.stringify(ids));
  }
  
  // Secret Unlocked Notification
  showSecretUnlockedNotification: boolean = false;
  unlockedSecretMessage: { keyPointName: string; secret: string } | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private executionService: TourExecutionService,
    private authService: AuthService,
    private encountersService: EncountersService
  ) {}

  ngOnInit(): void {
    // Check if user is tourist
    this.authService.user$.subscribe(user => {
      this.user = user;
      if (user.role !== 'tourist') {
        this.errorMessage = 'Only tourists can start tours';
        this.router.navigate(['/home']);
        return;
      }
    });

    this.tourId = Number(this.route.snapshot.paramMap.get('tourId'));
    
    if (!this.tourId || isNaN(this.tourId)) {
      this.errorMessage = 'Invalid tour ID';
      return;
    }

    // Check if there's already an active execution for this tour
    this.checkActiveExecution();
  }

  ngAfterViewInit(): void {
    // Don't initialize map here - wait until tour is started
  }

  private async reverseGeocode(lat: number, lon: number): Promise<string> {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`);
      const data = await response.json();
      
      if (data && data.address) {
        const addr = data.address;
        const parts = [];
        
        if (addr.road) parts.push(addr.road);
        if (addr.house_number) parts.push(addr.house_number);
        if (addr.city || addr.town || addr.village) parts.push(addr.city || addr.town || addr.village);
        if (addr.country) parts.push(addr.country);
        
        return parts.length > 0 ? parts.join(', ') : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      }
      return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    }
  }

  initializeMap(): void {
    const mapElement = document.getElementById('mainMap');
    if (!mapElement) {
      console.error('mainMap element not found in DOM!');
      return;
    }
    
    if (this.mainMap) {
      return; // Already initialized
    }
    
    console.log('Initializing map...');
    
    // Create map centered on Novi Sad, Serbia (default position)
    this.mainMap = L.map('mainMap', {
      center: [this.currentPosition.latitude, this.currentPosition.longitude],
      zoom: 13,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.mainMap);
    
    // Add click handler for position simulation
    this.mainMap.on('click', (e: L.LeafletMouseEvent) => {
      this.onMapClick(e);
    });
    
    // Add initial position marker
    this.updateCurrentPositionMarker();
    
    console.log('Map initialized successfully');
  }

  onMapClick(e: L.LeafletMouseEvent): void {
    // Update current position to clicked location
    this.currentPosition = {
      latitude: e.latlng.lat,
      longitude: e.latlng.lng
    };
    
    console.log('New position selected:', this.currentPosition);
    
    // Update address
    this.reverseGeocode(e.latlng.lat, e.latlng.lng).then(address => {
      this.currentAddress = address;
    });
    
    // Update position marker
    this.updateCurrentPositionMarker();
    
    // If tour is started, update route and check progress
    if (this.tourStarted && this.tourExecution) {
      this.updateRouteToKeyPoint();
      this.checkProgress();
    }
  }

  updateCurrentPositionMarker(): void {
    if (!this.mainMap) return;
    
    // Remove old marker
    if (this.currentPositionMarker) {
      this.mainMap.removeLayer(this.currentPositionMarker);
    }
    
    // Red marker for current position
    const currentPosIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
    
    this.currentPositionMarker = L.marker(
      [this.currentPosition.latitude, this.currentPosition.longitude],
      { icon: currentPosIcon }
    ).addTo(this.mainMap)
     .bindPopup('<strong>Your Current Position</strong><br>Click anywhere on the map to change your position');
  }

  checkActiveExecution(): void {
    this.executionService.getActiveTourExecution(this.tourId).subscribe({
      next: (response) => {
        console.log('Active execution found:', response);
        
        // Proveri da li je response validan objekat (ne prazan array ili null)
        if (response && typeof response === 'object' && !Array.isArray(response) && response.tourExecutionId) {
          // Convert response to TourExecution format
          this.tourExecution = {
            id: response.tourExecutionId,
            tourId: response.tourId,
            touristId: response.touristId,
            status: response.status === 'STARTED' ? 0 : 0, // Active
            startTime: new Date(response.startTime),
            initialPosition: response.initialPosition,
            executionKeyPoints: [],
            lastActivity: new Date()
          };
          
          // Učitaj prethodno prikazane tajne iz localStorage NAKON što se učita tour execution
          this.loadDisplayedSecretsFromStorage();
          console.log('💾 Loaded displayed secrets from localStorage:', Array.from(this.displayedSecretKeyPointIds));
          
          this.firstKeyPoint = response.firstKeyPoint || null;
          this.pathToFirstKeyPoint = response.routeToFirstKeyPoint || [];
          this.tourStarted = true;
          
          // Load addresses
          this.reverseGeocode(this.currentPosition.latitude, this.currentPosition.longitude).then(addr => {
            this.currentAddress = addr;
          });
          if (this.firstKeyPoint) {
            this.reverseGeocode(this.firstKeyPoint.latitude, this.firstKeyPoint.longitude).then(addr => {
              this.nextKeyPointAddress = addr;
            });
          }
          
          // Display map with key points
          setTimeout(() => {
            this.initializeMap();
            this.displayKeyPointsOnMap();
            this.updateRouteToKeyPoint();
          }, 500);

          // Učitaj izazove za poslednju completed key point (ako postoji)
          this.loadChallengesOnInit();
          
          this.startProgressTracking();
        } else {
          // No active execution, auto-start the tour
          this.autoStartTour();
          return;
        }
        
        // Check if tour is already completed or abandoned - don't show it
        if (response.status === 'COMPLETED' || response.status === 'ABANDONED') {
          alert('This tour has already been completed. Please start a new tour.');
          this.router.navigate(['/tours']);
          return;
        }
        
        // Convert response to TourExecution format
        // Ensure startTime is a valid Date object
        let startTime = new Date();
        if (response.startTime) {
          const parsedDate = new Date(response.startTime);
          if (!isNaN(parsedDate.getTime())) {
            startTime = parsedDate;
          }
        }
        
        this.tourExecution = {
          id: response.tourExecutionId,
          tourId: response.tourId,
          touristId: response.touristId,
          status: response.status === 'STARTED' ? 0 : 0, // Active
          startTime: startTime,
          initialPosition: response.initialPosition,
          executionKeyPoints: [],
          lastActivity: new Date()
        };
        
        this.firstKeyPoint = response.firstKeyPoint || null;
        this.pathToFirstKeyPoint = response.routeToFirstKeyPoint || [];
        this.tourStarted = true;
        
        // Load addresses
        this.reverseGeocode(this.currentPosition.latitude, this.currentPosition.longitude).then(addr => {
          this.currentAddress = addr;
        });
        if (this.firstKeyPoint) {
          this.reverseGeocode(this.firstKeyPoint.latitude, this.firstKeyPoint.longitude).then(addr => {
            this.nextKeyPointAddress = addr;
          });
        }
        
        // Display map with key points
        setTimeout(() => {
          this.initializeMap();
          this.displayKeyPointsOnMap();
          this.updateRouteToKeyPoint();
        }, 500);
        
        this.startProgressTracking();
      },
      error: (err) => {
        // 404 is expected when there's no active execution
        // Auto-start the tour
        this.autoStartTour();
      }
    });
  }

  autoStartTour(): void {
    if (this.isLoading || this.tourExecution) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const startDto: TourExecutionStart = {
      tourId: this.tourId,
      latitude: this.currentPosition.latitude,
      longitude: this.currentPosition.longitude
    };

    this.executionService.startTour(startDto).subscribe({
      next: (response: TourExecutionStartResultDto) => {
        console.log('Tour started successfully:', response);
        
        // Convert response to TourExecution format
        // Ensure startTime is a valid Date object
        let startTime = new Date();
        if (response.startTime) {
          const parsedDate = new Date(response.startTime);
          if (!isNaN(parsedDate.getTime())) {
            startTime = parsedDate;
          }
        }
        
        this.tourExecution = {
          id: response.tourExecutionId,
          tourId: response.tourId,
          touristId: response.touristId,
          status: response.status === 'STARTED' ? 0 : 0, // Active
          startTime: startTime,
          initialPosition: response.initialPosition,
          executionKeyPoints: [],
          lastActivity: new Date()
        };
        
        this.firstKeyPoint = response.firstKeyPoint || null;
        this.pathToFirstKeyPoint = response.routeToFirstKeyPoint || [];
        this.tourStarted = true;

        console.log('First Key Point received:', this.firstKeyPoint);
        console.log('Current Position:', this.currentPosition);
        
        // Load addresses
        this.reverseGeocode(this.currentPosition.latitude, this.currentPosition.longitude).then(addr => {
          this.currentAddress = addr;
        });
        if (this.firstKeyPoint) {
          this.reverseGeocode(this.firstKeyPoint.latitude, this.firstKeyPoint.longitude).then(addr => {
            this.nextKeyPointAddress = addr;
          });
        }

        this.isLoading = false;

        // Display key points and route on map
        setTimeout(() => {
          this.initializeMap();
          this.displayKeyPointsOnMap();
          this.updateRouteToKeyPoint();
        }, 500);
        
        this.startProgressTracking();
      },
      error: (err) => {
        console.error('Error starting tour:', err);
        this.isLoading = false;
        
        if (err.error && err.error.detail) {
          this.errorMessage = err.error.detail;
        } else if (err.error && err.error.title) {
          this.errorMessage = err.error.title;
        } else {
          this.errorMessage = 'Failed to start tour. Please try again.';
        }
      }
    });
  }

  displayKeyPointsOnMap(): void {
    if (!this.mainMap || !this.firstKeyPoint) return;
    
    // Clear existing key point markers
    this.keyPointMarkers.forEach(marker => {
      this.mainMap!.removeLayer(marker);
    });
    this.keyPointMarkers = [];
    
    // Green marker for key points
    const keyPointIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
    
    // Add marker for first/next key point
    const marker = L.marker(
      [this.firstKeyPoint.latitude, this.firstKeyPoint.longitude],
      { icon: keyPointIcon }
    ).addTo(this.mainMap)
     .bindPopup(`
        <div>
          <h4>${this.firstKeyPoint.name}</h4>
          <p>${this.firstKeyPoint.description || ''}</p>
        </div>
      `);
    
    this.keyPointMarkers.push(marker);
  }

  updateRouteToKeyPoint(): void {
    if (!this.mainMap) return;
    
    // Remove old routing control first
    if (this.routingControl) {
      this.mainMap.removeControl(this.routingControl);
      this.routingControl = null;
    }
    
    // Don't show route if there's no next key point (tour completed)
    if (!this.firstKeyPoint) {
      console.log('No next key point - tour completed, not showing route');
      return;
    }
    
    console.log('Updating route to key point');
    console.log('Current position:', this.currentPosition);
    console.log('Key point:', this.firstKeyPoint);
    
    // Create new routing to next key point
    try {
      this.routingControl = (L as any).Routing.control({
        waypoints: [
          L.latLng(this.currentPosition.latitude, this.currentPosition.longitude),
          L.latLng(this.firstKeyPoint.latitude, this.firstKeyPoint.longitude)
        ],
        routeWhileDragging: false,
        addWaypoints: false,
        lineOptions: {
          styles: [{ color: 'blue', opacity: 0.7, weight: 5 }]
        },
        createMarker: () => null,
        show: false
      }).addTo(this.mainMap);
      
      // When route is calculated, fit map bounds
      this.routingControl.on('routesfound', (e: any) => {
        console.log('Route found!', e);
        try {
          const routes = e.routes;
          if (routes && routes[0] && routes[0].bounds) {
            const bounds = routes[0].bounds;
            this.mainMap!.fitBounds(bounds, { padding: [50, 50] });
          }
        } catch (err) {
          console.warn('Could not fit bounds:', err);
        }
      });
    } catch (err) {
      console.error('Error creating routing control:', err);
    }
  }

  completeTour(): void {
    if (!this.tourExecution || !this.tourExecution.id) {
      return;
    }

    if (this.progressCheckInterval) {
      clearInterval(this.progressCheckInterval);
    }

    this.executionService.completeTour(this.tourExecution.id).subscribe({
      next: (result) => {
        console.log('Tour completed:', result);
        let endTime = 'now';
        if (result.endTime) {
          const endDate = new Date(result.endTime);
          if (!isNaN(endDate.getTime())) {
            endTime = endDate.toLocaleString();
          }
        } else if (result.lastActivity) {
          const lastActivityDate = new Date(result.lastActivity);
          if (!isNaN(lastActivityDate.getTime())) {
            endTime = lastActivityDate.toLocaleString();
          }
        }
        alert(`Tour completed successfully!\nCompleted at: ${endTime}`);
        this.router.navigate(['/my-tours']);
      },
      error: (err) => {
        console.error('Error completing tour:', err);
        if (err.error && err.error.detail) {
          alert(`Failed to complete tour: ${err.error.detail}`);
        } else {
          alert('Failed to complete tour');
        }
      }
    });
  }

  abandonTour(): void {
    if (!this.tourExecution || !this.tourExecution.id) {
      return;
    }

    const confirmed = confirm('Are you sure you want to abandon this tour?');
    if (!confirmed) {
      return;
    }

    if (this.progressCheckInterval) {
      clearInterval(this.progressCheckInterval);
    }

    this.executionService.abandonTour(this.tourExecution.id).subscribe({
      next: (result) => {
        console.log('Tour abandoned:', result);
        let endTime = 'now';
        if (result.endTime) {
          const endDate = new Date(result.endTime);
          if (!isNaN(endDate.getTime())) {
            endTime = endDate.toLocaleString();
          }
        } else if (result.lastActivity) {
          const lastActivityDate = new Date(result.lastActivity);
          if (!isNaN(lastActivityDate.getTime())) {
            endTime = lastActivityDate.toLocaleString();
          }
        }
        alert(`Tour abandoned.\nAbandoned at: ${endTime}`);
        this.router.navigate(['/my-tours']);
      },
      error: (err) => {
        console.error('Error abandoning tour:', err);
        if (err.error && err.error.detail) {
          alert(`Failed to abandon tour: ${err.error.detail}`);
        } else {
          alert('Failed to abandon tour');
        }
      }
    });
  }

  // Progress Tracking Methods
  startProgressTracking(): void {
    // Check progress immediately
    this.checkProgress();
    
    // Then check every 10 seconds
    this.progressCheckInterval = setInterval(() => {
      this.checkProgress();
    }, 10000); // 10 seconds
  }

  checkProgress(): void {
    if (!this.tourExecution || !this.tourExecution.id) {
      return;
    }

    // Call backend check-progress endpoint with current position
    this.executionService.checkProgress(this.tourExecution.id, {
      latitude: this.currentPosition.latitude,
      longitude: this.currentPosition.longitude
    }).subscribe({
      next: (response) => {
        console.log('=== PROGRESS RESPONSE ===');
        console.log('Full response:', response);
        console.log('Progress %:', response.progressPercentage);
        console.log('Key point completed:', response.keyPointCompleted);
        console.log('Completed key point:', response.completedKeyPoint);
        console.log('Has challenges:', response.hasAvailableChallenges);
        console.log('All completed key points:', response.allCompletedKeyPoints);
        console.log('========================');
        
        // Update UI with ALL completed key points from backend
        this.progressPercentage = response.progressPercentage;
        
        // Update completed key points with COMPLETE list from backend
        if (response.allCompletedKeyPoints && response.allCompletedKeyPoints.length > 0) {
          this.completedKeyPoints = response.allCompletedKeyPoints;
          console.log('Updated completedKeyPoints:', this.completedKeyPoints);
        }
        
        // Update next key point (always, not just when newly completed)
        if (response.nextKeyPoint) {
          this.firstKeyPoint = response.nextKeyPoint;
          this.displayKeyPointsOnMap();
          this.updateRouteToKeyPoint();
        } else {
          // No more key points - all completed
          this.firstKeyPoint = null;
        }
        
        // If key point was just completed, check challenges before showing secret
        if (response.keyPointCompleted && response.completedKeyPoint) {
          console.log('🎉 KEY POINT JUST COMPLETED!');
          // Sačuvaj podatke o tajni koja čeka
          this.pendingSecretData = response.completedKeyPoint;
          
          // Učitaj izazove za ovu key point i proveri da li možemo da prikažemo tajnu
          if (response.completedKeyPoint.keyPointId) {
            console.log('Loading challenges for completed key point...');
            this.currentKeyPointId = response.completedKeyPoint.keyPointId;
            this.loadAvailableChallenges(response.completedKeyPoint.keyPointId);
          }
        } else if (!this.pendingSecretData && response.allCompletedKeyPoints && response.allCompletedKeyPoints.length > 0) {
          // Proveri da li postoji completed key point bez pending tajne (refresh scenario)
          const lastCompletedKeyPoint = response.allCompletedKeyPoints[response.allCompletedKeyPoints.length - 1];
          
          if (lastCompletedKeyPoint && lastCompletedKeyPoint.keyPointId) {
            console.log('📋 Found completed key point from previous session, loading challenges to verify if modal needed...');
            
            // NE postavljamo pendingSecretData jer ne želimo da prikažemo notification na refresh
            // Samo učitaj izazove da proveriš da li treba da prikažeš modal (ako nisu svi završeni)
            this.currentKeyPointId = lastCompletedKeyPoint.keyPointId;
            this.loadAvailableChallengesWithoutNotification(lastCompletedKeyPoint.keyPointId);
          }
        }
      },
      error: (err) => {
        console.error('Error checking progress:', err);
      }
    });
  }

  viewSecrets(): void {
    if (!this.tourExecution || !this.tourExecution.id) {
      return;
    }

    this.executionService.getUnlockedSecrets(this.tourExecution.id).subscribe({
      next: (response) => {
        this.unlockedSecrets = response.secrets || [];
        this.showSecretsModal = true;
      },
      error: (err) => {
        console.error('Error loading secrets:', err);
        alert('Failed to load secrets');
      }
    });
  }

  // KeyPoint Challenges Methods
  loadAvailableChallenges(keyPointId: number): void {
    console.log('🔍 Loading challenges for KeyPoint ID:', keyPointId);
    
    this.encountersService.getKeyPointChallenges(keyPointId).subscribe({
      next: (challenges: ChallengeDto[]) => {
        console.log('📦 Received challenges from backend:', challenges);
        console.log('📊 Number of challenges:', challenges ? challenges.length : 0);
        
        this.availableChallenges = challenges || [];
        this.currentKeyPointId = keyPointId;
        
        // Sačuvaj challenges u Map za ovu ključnu tačku
        if (challenges && challenges.length > 0) {
          this.keyPointChallengesMap.set(keyPointId, challenges);
          
          // Log details about each challenge
          challenges.forEach((ch, index) => {
            console.log(`Challenge ${index + 1}:`, {
              id: ch.id,
              title: ch.title,
              type: ch.type,
              isRequiredForSecret: ch.isRequiredForSecret,
              requiredNumberOfPeople: (ch as any).requiredNumberOfPeople
            });
          });
        }
        
        // Proveri da li postoje required izazovi
        const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
        console.log('⚠️ Required challenges:', requiredChallenges.length);
        
        if (requiredChallenges.length > 0) {
          // IMA obaveznih izazova - učitaj completed challenges i proveri
          console.log('🔒 Has required challenges - checking completion status...');
          this.checkAndDisplaySecretIfReady();
        } else {
          // NEMA obaveznih izazova
          if (this.availableChallenges.length > 0) {
            // Ali IMA običnih izazova - prikaži modal da korisnik može da ih uradi
            console.log('📋 No required challenges, but has optional challenges - showing modal');
            this.showChallengesNotification = true;
            // Prikaži tajnu odmah jer nema obaveznih uslova
            this.displayPendingSecret();
          } else {
            // NEMA nikakvih izazova - samo prikaži tajnu
            console.log('✅ No challenges at all - showing secret immediately');
            this.displayPendingSecret();
            this.showChallengesNotification = false;
          }
          // Ukloni iz pending jer tajna je već otključana
          if (this.currentKeyPointId) {
            this.keyPointsWithPendingChallenges.delete(this.currentKeyPointId);
          }
        }
      },
      error: (err) => {
        console.error('❌ Error loading challenges:', err);
        console.error('Error details:', err.error);
        // Ako nema izazova, prikazuj modal da korisnik vidi da nema izazova
        this.showChallengesNotification = true;
      }
    });
  }

  // Učitaj izazove bez prikazivanja notifikacije (za refresh scenario)
  loadAvailableChallengesWithoutNotification(keyPointId: number): void {
    console.log('🔍 Loading challenges for KeyPoint ID (refresh scenario):', keyPointId);
    
    // Ako je tajna već otključana i prikazana, ne prikazuj modal
    if (this.displayedSecretKeyPointIds.has(keyPointId)) {
      console.log('⏭️ Secret already unlocked for this key point, skipping modal...');
      return;
    }
    
    this.encountersService.getKeyPointChallenges(keyPointId).subscribe({
      next: (challenges: ChallengeDto[]) => {
        this.availableChallenges = challenges || [];
        this.currentKeyPointId = keyPointId;
        
        // Proveri da li postoje required izazovi
        const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
        
        if (requiredChallenges.length > 0) {
          // Proveri da li su svi završeni
          this.encountersService.getCompletedEncounters().subscribe({
            next: (completedEncounters: any[]) => {
              this.completedChallengeIds = completedEncounters
                .map(e => e.encounterId || e.challengeId || e.id)
                .filter(id => id);
              
              const allRequiredCompleted = requiredChallenges.every(ch => 
                this.completedChallengeIds.includes(ch.id!)
              );
              
              // Ako su svi izazovi završeni, prikaži modal sa enabled "Unlock Secret" dugmetom
              if (allRequiredCompleted) {
                console.log('✅ All required challenges completed - showing modal with unlock button');
                this.showChallengesNotification = true;
                // Označi da je modal prikazan kako se ne bi ponavljao
                this.displayedChallengesModalKeyPointIds.add(keyPointId);
              } else if (!this.displayedChallengesModalKeyPointIds.has(keyPointId)) {
                // Ako nisu svi završeni I modal još nije bio prikazan, prikaži ga
                console.log('⏳ Not all challenges completed - showing modal');
                this.showChallengesNotification = true;
                this.displayedChallengesModalKeyPointIds.add(keyPointId);
              }
            },
            error: (err) => {
              console.error('Error loading completed challenges:', err);
            }
          });
        }
        // Ako nema required izazova, ne prikazuj ništa jer je već sve otključano
      },
      error: (err) => {
        console.error('❌ Error loading challenges:', err);
      }
    });
  }

  closeChallengesNotification(): void {
    this.showChallengesNotification = false;
    // Ne brišemo availableChallenges i currentKeyPointId da bi korisnik mogao kasnije da ih vidi
  }

  viewAvailableChallenges(): void {
    // Prvo proveri da li postoji currentKeyPointId (najnoviji sa challenges)
    let keyPointId: number | null = null;
    
    if (this.currentKeyPointId && this.availableChallenges && this.availableChallenges.length > 0) {
      // Već imamo učitane izazove za trenutni key point - samo prikaži modal
      keyPointId = this.currentKeyPointId;
      console.log('✅ Using current key point with challenges:', keyPointId);
      this.showChallengesNotification = true;
      return;
    }
    
    // Proveri da li ima sačuvanih challenges u Map (optional challenges koji nisu completovani)
    if (this.keyPointChallengesMap.size > 0) {
      // Uzmi poslednji (najnoviji) key point iz Map-a
      const keyPointIds = Array.from(this.keyPointChallengesMap.keys());
      keyPointId = keyPointIds[keyPointIds.length - 1];
      
      // Učitaj challenges iz Map-a
      const savedChallenges = this.keyPointChallengesMap.get(keyPointId);
      if (savedChallenges) {
        this.currentKeyPointId = keyPointId;
        this.availableChallenges = savedChallenges;
        console.log('✅ Loaded challenges from Map for key point:', keyPointId);
        
        // Osveži listu završenih challenges da se filtiraju completovani
        this.encountersService.getCompletedEncounters().subscribe({
          next: (completedEncounters: any[]) => {
            this.completedChallengeIds = completedEncounters
              .map(e => e.encounterId || e.challengeId || e.id)
              .filter(id => id);
            
            // Proveri da li su SVI challenges iz Map-a završeni
            const allCompleted = this.availableChallenges.every(ch => 
              this.completedChallengeIds.includes(ch.id!)
            );
            
            if (allCompleted) {
              // Svi su završeni - ukloni iz Map-a
              this.keyPointChallengesMap.delete(keyPointId!);
              console.log('✅ All challenges completed, removed from Map');
              
              // Proveri da li ima drugih key points sa challenges
              if (this.keyPointChallengesMap.size > 0 || this.keyPointsWithPendingChallenges.size > 0) {
                // Ima drugih - rekurzivno pozovi ponovo
                this.viewAvailableChallenges();
              } else {
                alert('All challenges completed! Great job! 🎉');
              }
            } else {
              // Ima nezavršenih - prikaži modal
              this.showChallengesNotification = true;
            }
          }
        });
        return;
      }
    }
    
    if (this.keyPointsWithPendingChallenges.size > 0) {
      // Uzmi prvi key point sa pending challenges
      keyPointId = Array.from(this.keyPointsWithPendingChallenges)[0];
      console.log('🔄 Loading challenges for key point with pending challenges:', keyPointId);
    } else {
      // Pronađi prvi key point koji ima nedostupnu tajnu (nije u displayedSecretKeyPointIds)
      const keyPointWithLockedSecret = this.completedKeyPoints.find(kp => 
        !this.displayedSecretKeyPointIds.has(kp.keyPointId)
      );
      
      if (keyPointWithLockedSecret) {
        keyPointId = keyPointWithLockedSecret.keyPointId;
        console.log('🔄 Loading challenges for key point with locked secret:', keyPointId);
      }
    }
    
    if (keyPointId) {
      this.currentKeyPointId = keyPointId;
      
      // Učitaj izazove za taj key point
      this.encountersService.getKeyPointChallenges(keyPointId).subscribe({
        next: (challenges: ChallengeDto[]) => {
          this.availableChallenges = challenges || [];
          
          if (this.availableChallenges.length > 0) {
            // Osveži listu završenih izazova
            this.encountersService.getCompletedEncounters().subscribe({
              next: (completedEncounters: any[]) => {
                this.completedChallengeIds = completedEncounters
                  .map(e => e.encounterId || e.challengeId || e.id)
                  .filter(id => id);
                
                console.log('✅ Completed challenge IDs:', this.completedChallengeIds);
                console.log('📋 Available challenges:', this.availableChallenges.map(c => ({ id: c.id, title: c.title, required: c.isRequiredForSecret })));
                this.showChallengesNotification = true;
              }
            });
          } else {
            alert('No challenges available for this key point');
          }
        },
        error: (err) => {
          console.error('❌ Error loading challenges:', err);
          alert('Error loading challenges');
        }
      });
    } else {
      alert('No locked secrets found - all secrets are already unlocked!');
    }
  }

  hasRequiredChallenges(): boolean {
    // Proveri da li postoje key points sa pending izazovima ili completed key points čije tajne NISU prikazane
    if (this.completedKeyPoints.length === 0) {
      return false;
    }
    
    // Proveri da li ima key points sa pending REQUIRED izazovima
    if (this.keyPointsWithPendingChallenges.size > 0) {
      return true;
    }
    
    // Proveri da li trenutno ima REQUIRED izazova za currentKeyPointId
    if (this.availableChallenges && this.availableChallenges.length > 0 && this.currentKeyPointId) {
      const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
      // Ako ima required challenges, vrati true - ima ih za prikaz
      if (requiredChallenges.length > 0) {
        return true;
      }
      // Ako nema required challenges, ali ima optional - NE vraćaj true, samo opcional
      // Padni kroz na sledeću proveru
    }
    
    // Proveri da li ima completed key points čije tajne nisu prikazane (required challenges)
    return this.completedKeyPoints.some(kp => {
      const keyPointId = kp.keyPointId;
      // Ako tajna nije u displayedSecretKeyPointIds, znači da postoje obavezni izazovi koji nisu završeni
      return !this.displayedSecretKeyPointIds.has(keyPointId);
    });
  }

  // Nova funkcija koja proverava da li su svi izazovi za key point zapravo završeni
  areAllChallengesCompleted(): boolean {
    // Ako nema izazova, nema ograničenja
    if (!this.availableChallenges || this.availableChallenges.length === 0) {
      return true;
    }

    // Uzmi samo required izazove
    const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
    
    // Ako nema required izazova, sve je otključano
    if (requiredChallenges.length === 0) {
      return true;
    }

    // Proveri da li su svi required izazovi završeni
    return requiredChallenges.every(ch => this.completedChallengeIds.includes(ch.id!));
  }

  canUnlockSecret(): boolean {
    // Može da otključa tajnu ako nema obaveznih izazova ILI su svi obavezni izazovi završeni
    const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
    
    if (requiredChallenges.length === 0) {
      return true; // Nema obaveznih izazova
    }
    
    // Proveri da li su svi obavezni izazovi završeni
    return requiredChallenges.every(ch => this.completedChallengeIds.includes(ch.id!));
  }
  
  hasRequiredChallengesForCurrentKeyPoint(): boolean {
    // Vraća true samo ako postoje REQUIRED izazovi za trenutni key point
    const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
    return requiredChallenges.length > 0;
  }
  
  hasAnyChallenges(): boolean {
    // Vraća true ako ima BILO KAKVIH izazova (required ili optional) za prikaz
    // Proveri trenutne challenges
    if (this.availableChallenges && this.availableChallenges.length > 0 && this.currentKeyPointId != null) {
      return true;
    }
    
    // Proveri da li ima sačuvanih challenges u Map
    if (this.keyPointChallengesMap.size > 0) {
      return true;
    }
    
    // Proveri pending challenges
    if (this.keyPointsWithPendingChallenges.size > 0) {
      return true;
    }
    
    // Proveri locked secrets
    return this.completedKeyPoints.some(kp => !this.displayedSecretKeyPointIds.has(kp.keyPointId));
  }
  
  checkAndDisplaySecretIfReady(): void {
    console.log('🔍 Checking if all required challenges are completed...');
    
    // Učitaj completed challenges
    this.encountersService.getCompletedEncounters().subscribe({
      next: (completedEncounters: any[]) => {
        console.log('📋 Completed encounters:', completedEncounters);
        
        // Sačuvaj IDs completed challenges (iz encounterCompletions)
        this.completedChallengeIds = completedEncounters
          .map(e => e.encounterId || e.challengeId || e.id)
          .filter(id => id);
        console.log('✅ Completed challenge IDs:', this.completedChallengeIds);
        
        const requiredChallenges = this.availableChallenges.filter(c => c.isRequiredForSecret);
        console.log('🔒 Required challenges for this key point:', requiredChallenges.map(c => c.id));
        
        // Proveri da li su svi obavezni izazovi završeni
        const allRequiredCompleted = requiredChallenges.every(ch => 
          this.completedChallengeIds.includes(ch.id!)
        );
        
        if (allRequiredCompleted) {
          console.log('🎉 All required challenges completed - showing secret!');
          this.displayPendingSecret();
          // NE prikazuj modal jer su svi izazovi završeni - samo prikaži notification
          this.showChallengesNotification = false;
          // Ukloni iz pending ako je bio tamo
          if (this.currentKeyPointId) {
            this.keyPointsWithPendingChallenges.delete(this.currentKeyPointId);
          }
        } else {
          console.log('⏳ Not all required challenges completed yet');
          const notCompleted = requiredChallenges.filter(ch => !this.completedChallengeIds.includes(ch.id!));
          console.log('❌ Missing challenges:', notCompleted.map(c => c.title));
          // Prikaži modal samo ako nisu svi završeni
          this.showChallengesNotification = true;
          // Označi da je modal prikazan za ovu key point
          if (this.currentKeyPointId) {
            this.displayedChallengesModalKeyPointIds.add(this.currentKeyPointId);
            // Dodaj u pending challenges jer nisu svi završeni
            this.keyPointsWithPendingChallenges.add(this.currentKeyPointId);
          }
        }
      },
      error: (err) => {
        console.error('Error loading completed challenges:', err);
        // Ako ne možemo da učitamo completed challenges, ne prikazujemo tajnu
      }
    });
  }
  
  displayPendingSecret(): void {
    if (!this.pendingSecretData) {
      console.log('No pending secret to display');
      return;
    }
    
    const keyPointId = this.pendingSecretData.keyPointId;
    
    console.log('🔍 displayPendingSecret called for keyPointId:', keyPointId);
    console.log('🔍 displayedSecretKeyPointIds:', Array.from(this.displayedSecretKeyPointIds));
    
    // Proveri da li je tajna već otključana (u localStorage)
    // Ako jeste, NE prikazuj notification ponovo, ali postavi da je prikazana
    if (keyPointId && this.displayedSecretKeyPointIds.has(keyPointId)) {
      console.log('✅ Secret already unlocked for this key point (from localStorage)');
      this.pendingSecretData = null;
      this.showChallengesNotification = false;
      return;
    }
    
    console.log('🎉 Displaying secret:', this.pendingSecretData);
    
    // Backend može da vrati 'secret' ili 'unlockedSecret'
    const secretText = this.pendingSecretData.secret || this.pendingSecretData.unlockedSecret;
    
    if (secretText) {
      // Prikaži notification toast umesto alert-a
      this.unlockedSecretMessage = {
        keyPointName: this.pendingSecretData.keyPointName || 'Key Point',
        secret: secretText
      };
      this.showSecretUnlockedNotification = true;
      
      // Auto-hide after 15 seconds
      setTimeout(() => {
        this.showSecretUnlockedNotification = false;
      }, 15000);
      
      // Označi da je tajna prikazana
      if (keyPointId) {
        this.displayedSecretKeyPointIds.add(keyPointId);
        this.saveDisplayedSecretsToStorage();
        console.log('✅ Marked secret as displayed for key point:', keyPointId);
      }
    }
    
    // Obriši pending secret nakon prikaza
    this.pendingSecretData = null;
  }

  unlockSecret(): void {
    if (!this.tourExecution || !this.currentKeyPointId) {
      alert('No key point to unlock!');
      return;
    }

    // Proveri da li su svi obavezni izazovi završeni
    if (!this.canUnlockSecret()) {
      alert('⚠️ You must complete all required challenges before unlocking the secret!');
      return;
    }

    console.log('🔓 Unlocking secret manually for key point:', this.currentKeyPointId);
    
    // Prvo proveri da li već postoji u completedKeyPoints
    const alreadyCompleted = this.completedKeyPoints.find(kp => kp.keyPointId === this.currentKeyPointId);
    const secretText = alreadyCompleted?.secret || alreadyCompleted?.unlockedSecret;
    
    if (alreadyCompleted && secretText) {
      console.log('✅ Found secret in completed key points:', alreadyCompleted);
      
      // Prikaži tajnu korisniku
      this.unlockedSecretMessage = {
        keyPointName: alreadyCompleted.keyPointName || 'Key Point',
        secret: secretText
      };
      this.showSecretUnlockedNotification = true;
      
      // Auto-hide after 15 seconds
      setTimeout(() => {
        this.showSecretUnlockedNotification = false;
      }, 15000);
      
      // Označi kao prikazanu
      this.displayedSecretKeyPointIds.add(this.currentKeyPointId!);
      this.saveDisplayedSecretsToStorage();
      
      // Ukloni iz pending challenges
      this.keyPointsWithPendingChallenges.delete(this.currentKeyPointId!);
      
      // Zatvori challenges modal
      this.showChallengesNotification = false;
      
      // NE BRIŠEMO availableChallenges i currentKeyPointId ako ima challenges za prikaz
      // Proveri da li svi challenges za ovaj key point su optional (nisu required)
      const hasOnlyOptionalChallenges = this.availableChallenges.length > 0 && 
        this.availableChallenges.every(c => !c.isRequiredForSecret);
      
      if (!hasOnlyOptionalChallenges) {
        // Ako ima required challenges ili nema challenges uopšte, očisti
        this.availableChallenges = [];
        this.currentKeyPointId = null;
      }
      // Ako su SVI challenges optional, čuvamo ih za "View Challenges" dugme
      
      this.pendingSecretData = null;
      
      // Osveži progress da se ažurira UI
      setTimeout(() => {
        this.checkProgress();
      }, 500);
      
      return;
    }
    
    // Ako nije u completedKeyPoints, pozovi backend endpoint
    this.executionService.completeKeyPoint(this.tourExecution.id!, this.currentKeyPointId)
      .subscribe({
        next: (response) => {
          console.log('✅ Secret response:', response);
          
          const responseSecret = response.secret || response.unlockedSecret;
          
          // Prikaži tajnu korisniku
          if (responseSecret) {
            this.unlockedSecretMessage = {
              keyPointName: response.keyPointName || 'Key Point',
              secret: responseSecret
            };
            this.showSecretUnlockedNotification = true;
            
            // Auto-hide after 15 seconds
            setTimeout(() => {
              this.showSecretUnlockedNotification = false;
            }, 15000);
            
            // Označi kao prikazanu
            this.displayedSecretKeyPointIds.add(this.currentKeyPointId!);
            this.saveDisplayedSecretsToStorage();
            
            // Ukloni iz pending challenges
            this.keyPointsWithPendingChallenges.delete(this.currentKeyPointId!);
          }

          // Zatvori challenges modal
          this.showChallengesNotification = false;
          
          // NE BRIŠEMO availableChallenges i currentKeyPointId ako ima optional challenges
          const hasOnlyOptionalChallenges = this.availableChallenges.length > 0 && 
            this.availableChallenges.every(c => !c.isRequiredForSecret);
          
          if (!hasOnlyOptionalChallenges) {
            this.availableChallenges = [];
            this.currentKeyPointId = null;
          }
          
          this.pendingSecretData = null;
          
          // Osveži progress da se ažurira UI
          setTimeout(() => {
            this.checkProgress();
          }, 500);
        },
        error: (err) => {
          console.error('❌ Error unlocking secret:', err);
          
          // Ako je 404, verovatno je već završeno - pokušaj da nađeš u completedKeyPoints
          if (err.status === 404) {
            const completed = this.completedKeyPoints.find(kp => kp.keyPointId === this.currentKeyPointId);
            const completedSecret = completed?.secret || completed?.unlockedSecret;
            
            if (completed && completedSecret) {
              // Prikaži tajnu korisniku
              this.unlockedSecretMessage = {
                keyPointName: completed.keyPointName || 'Key Point',
                secret: completedSecret
              };
              this.showSecretUnlockedNotification = true;
              
              // Auto-hide after 15 seconds
              setTimeout(() => {
                this.showSecretUnlockedNotification = false;
              }, 15000);
              
              this.displayedSecretKeyPointIds.add(this.currentKeyPointId!);
              this.saveDisplayedSecretsToStorage();
              
              // Ukloni iz pending challenges
              this.keyPointsWithPendingChallenges.delete(this.currentKeyPointId!);
              
              this.showChallengesNotification = false;
              
              // NE BRIŠEMO availableChallenges i currentKeyPointId ako ima optional challenges
              const hasOnlyOptionalChallenges = this.availableChallenges.length > 0 && 
                this.availableChallenges.every(c => !c.isRequiredForSecret);
              
              if (!hasOnlyOptionalChallenges) {
                this.availableChallenges = [];
                this.currentKeyPointId = null;
              }
              
              this.pendingSecretData = null;
              
              // Osveži progress da se ažurira UI
              setTimeout(() => {
                this.checkProgress();
              }, 500);
            } else {
              alert('Error: Secret not found. Key point may not be completed yet.');
            }
          } else {
            alert('Failed to unlock secret: ' + (err.error?.message || err.error?.title || 'Unknown error'));
          }
        }
      });
  }

  // Učitaj izazove nakon refresh-a stranice
  loadChallengesOnInit(): void {
    // CheckProgress će automatski učitati izazove i proveriti tajnu
    // Ne treba ništa ekstra ovde
    console.log('💡 Waiting for checkProgress to load challenges and secrets...');
  }

  // Proveri da li su svi required izazovi završeni
  checkAndUnlockSecret(keyPoint: any): void {
    // OVA METODA SE VIŠE NE KORISTI - tajna se otključava samo preko unlockSecret() metode
    // koja poziva /complete-keypoint endpoint
    console.log('⚠️ checkAndUnlockSecret is deprecated - use unlockSecret() instead');
  }

  viewChallengeDetails(challenge: ChallengeDto): void {
    // Navigate to encounters page where tourist can see and activate challenges
    this.showChallengesNotification = false;
    this.router.navigate(['/encounters']);
  }

  activateChallenge(challenge: ChallengeDto): void {
    console.log('🎯 Navigating to All Encounters page for challenge:', challenge);
    
    // Zatvori modal i odvedi na stranicu sa svim izazovima
    this.showChallengesNotification = false;
    this.router.navigate(['/all-encounters']);
  }

  closeSecretsModal(): void {
    this.showSecretsModal = false;
  }

  closeSecretUnlockedNotification(): void {
    this.showSecretUnlockedNotification = false;
    this.unlockedSecretMessage = null;
  }

  ngOnDestroy(): void {
    // Stop interval when user leaves page
    if (this.progressCheckInterval) {
      clearInterval(this.progressCheckInterval);
    }
  }
}
