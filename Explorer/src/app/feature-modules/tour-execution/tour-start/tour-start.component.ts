import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TourExecutionService } from '../tour-execution.service';
import { TourExecution, TourExecutionStart, TourExecutionStartResultDto, KeyPointDto, TrackPoint } from '../model/tour-execution.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private executionService: TourExecutionService,
    private authService: AuthService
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
        // Check if response is valid (not null, not empty array, has required properties)
        if (!response || (Array.isArray(response) && response.length === 0) || !response.tourExecutionId) {
          // No active execution - auto-start the tour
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
        console.log('Progress response:', response);
        
        // Update UI with ALL completed key points from backend
        this.progressPercentage = response.progressPercentage;
        
        // Update completed key points with COMPLETE list from backend
        if (response.allCompletedKeyPoints && response.allCompletedKeyPoints.length > 0) {
          this.completedKeyPoints = response.allCompletedKeyPoints;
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
        
        // If key point was just completed, show alert
        if (response.keyPointCompleted && response.completedKeyPoint) {
          alert(`🎉 Secret Unlocked!\n\n${response.completedKeyPoint.keyPointName}\n\n${response.completedKeyPoint.unlockedSecret}`);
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

  closeSecretsModal(): void {
    this.showSecretsModal = false;
  }

  ngOnDestroy(): void {
    // Stop interval when user leaves page
    if (this.progressCheckInterval) {
      clearInterval(this.progressCheckInterval);
    }
  }
}
