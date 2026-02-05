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
  positionSelected = false;
  loadingPosition = false;

  // Position simulator - default Novi Sad coordinates
  currentPosition: TrackPoint = {
    latitude: 45.2671,
    longitude: 19.8335
  };

  private positionMap: L.Map | undefined;
  private positionMarker: L.Marker | undefined;
  private routingControl: any;
  private routeMap: L.Map | undefined;

  // Progress Tracking (Osoba 2)
  private progressCheckInterval: any;
  progressPercentage: number = 0;
  completedKeyPoints: any[] = [];
  showSecretsModal: boolean = false;
  unlockedSecrets: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private executionService: TourExecutionService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Provera da li je korisnik turista
    this.authService.user$.subscribe(user => {
      this.user = user;
      if (user.role !== 'tourist') {
        this.errorMessage = 'Only tourists can start tours';
        this.router.navigate(['/home']);
        return;
      }
    });

    this.tourId = Number(this.route.snapshot.paramMap.get('tourId'));
    
    if (!this.tourId) {
      this.errorMessage = 'Invalid tour ID';
      return;
    }

    // Proveravamo da li već postoji aktivna sesija za ovu turu
    this.checkActiveExecution();
    
    // Učitaj poziciju iz Position Simulator-a
    this.loadPositionFromSimulator();
  }

  loadPositionFromSimulator(): void {
    this.loadingPosition = true;
    console.log('Loading position from backend...');
    
    // Učitaj poziciju sa backend-a
    this.executionService.getTouristPosition().subscribe({
      next: (position) => {
        console.log('Position received from backend:', position);
        
        this.currentPosition = {
          latitude: position.latitude,
          longitude: position.longitude
        };
        this.positionSelected = true;
        this.loadingPosition = false;
        console.log('Position loaded successfully:', this.currentPosition);
      },
      error: (err) => {
        console.error('Error loading position from backend:', err);
        this.positionSelected = false;
        this.loadingPosition = false;
      }
    });
  }

  ngAfterViewInit(): void {
    // Ne inicijalizujemo mapu ovde, već tek nakon startovanja ture
  }

  checkActiveExecution(): void {
    this.executionService.getActiveTourExecution(this.tourId).subscribe({
      next: (response) => {
        if (response) {
          console.log('Active execution found:', response);
          
          // Konvertuj response u TourExecution format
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
          
          this.firstKeyPoint = response.firstKeyPoint || null;
          this.pathToFirstKeyPoint = response.routeToFirstKeyPoint || [];
          
          // Prikaz mape ako postoji putanja
          if (this.firstKeyPoint) {
            setTimeout(() => {
              this.displayRouteOnMap();
            }, 500);
          }

          
          this.startProgressTracking();
        }
      },
      error: (err) => {
        console.log('No active execution found (this is OK)', err);
      }
    });
  }

  onStartTour(): void {
    if (this.isLoading || this.tourExecution) {
      return;
    }

    if (!this.positionSelected) {
      this.errorMessage = 'Please select your position in Position Simulator first';
      return;
    }

    // Confirmation dialog sa upozorenjem o kupovini
    const confirmed = confirm(
      'Important: Make sure you have purchased this tour before starting.\n\n' +
      'Do you want to start the tour?'
    );
    
    if (!confirmed) {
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
        
        // Konvertuj response u TourExecution format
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
        
        this.firstKeyPoint = response.firstKeyPoint || null;
        this.pathToFirstKeyPoint = response.routeToFirstKeyPoint || [];

        console.log('First Key Point received:', this.firstKeyPoint);
        console.log('Current Position:', this.currentPosition);

        this.isLoading = false;

        // Ako imamo putanju, prikažemo je na mapi sa malim odlaganjem
        if (this.firstKeyPoint) {
          setTimeout(() => {
            this.displayRouteOnMap();
          }, 500);
        }

        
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

  displayRouteOnMap(): void {
    console.log('displayRouteOnMap called');
    console.log('Current position:', this.currentPosition);
    console.log('First key point:', this.firstKeyPoint);
    
    // Kreiraj mapu za prikaz rute
    setTimeout(() => {
      console.log('Timeout started, checking for routeMap element...');
      const mapElement = document.getElementById('routeMap');
      console.log('Map element found:', mapElement);
      
      if (!mapElement) {
        console.error('routeMap element not found in DOM!');
        return;
      }
      
      if (!this.routeMap) {
        console.log('Creating new Leaflet map...');
        
        try {
          this.routeMap = L.map('routeMap', {
            center: [this.currentPosition.latitude, this.currentPosition.longitude],
            zoom: 13,
          });

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 18,
          }).addTo(this.routeMap);
          
          console.log('Map created successfully');
        } catch (err) {
          console.error('Error creating map:', err);
          return;
        }
      }

      // Crveni marker za trenutnu poziciju
      const currentPosIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      // Zeleni marker za prvu ključnu tačku
      const keyPointIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      // Dodaj marker za trenutnu poziciju
      console.log('Adding current position marker...');
      L.marker([this.currentPosition.latitude, this.currentPosition.longitude], { icon: currentPosIcon })
        .addTo(this.routeMap!)
        .bindPopup('<strong>Your Position</strong>');

      // Dodaj marker za prvu ključnu tačku
      if (this.firstKeyPoint) {
        console.log('Adding first key point marker...');
        L.marker([this.firstKeyPoint.latitude, this.firstKeyPoint.longitude], { icon: keyPointIcon })
          .addTo(this.routeMap!)
          .bindPopup(`
            <div>
              <h4>${this.firstKeyPoint.name}</h4>
              <p>${this.firstKeyPoint.description || ''}</p>
            </div>
          `);
        
        console.log('Creating routing control...');
        console.log('Waypoint 1 (current):', this.currentPosition.latitude, this.currentPosition.longitude);
        console.log('Waypoint 2 (key point):', this.firstKeyPoint.latitude, this.firstKeyPoint.longitude);
        
        // Proveri da li su koordinate validne
        if (!this.currentPosition.latitude || !this.currentPosition.longitude ||
            !this.firstKeyPoint.latitude || !this.firstKeyPoint.longitude) {
          console.error('Invalid coordinates!');
          return;
        }
        
        // Koristi Leaflet Routing Machine za routing po ulicama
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
          }).addTo(this.routeMap!);
          
          console.log('Routing control added');

          // Kada se ruta izračuna, fituj mapu
          this.routingControl.on('routesfound', (e: any) => {
            console.log('Route found!', e);
            try {
              const routes = e.routes;
              if (routes && routes[0] && routes[0].bounds) {
                const bounds = routes[0].bounds;
                this.routeMap!.fitBounds(bounds, { padding: [50, 50] });
              } else {
                // Fallback: center between two points
                const centerLat = (this.currentPosition.latitude + this.firstKeyPoint!.latitude) / 2;
                const centerLng = (this.currentPosition.longitude + this.firstKeyPoint!.longitude) / 2;
                this.routeMap!.setView([centerLat, centerLng], 13);
              }
            } catch (err) {
                console.warn('Could not fit bounds, using fallback view:', err);
              // Fallback: center on current position
              this.routeMap!.setView([this.currentPosition.latitude, this.currentPosition.longitude], 13);
            }
          });
        } catch (err) {
            console.error('Error creating routing control:', err);
        }
      }
    }, 500);  // Increased timeout to 500ms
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
        const endTime = new Date(result.endTime || result.lastActivity).toLocaleString();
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
        const endTime = new Date(result.endTime || result.lastActivity).toLocaleString();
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

  // Progress Tracking Methods (Osoba 2)
  startProgressTracking(): void {
    // Proveri napredak odmah
    this.checkProgress();
    
    // Zatim proveri na svakih 10 sekundi
    this.progressCheckInterval = setInterval(() => {
      this.checkProgress();
    }, 10000); // 10 sekundi
  }

  checkProgress(): void {
    if (!this.tourExecution || !this.tourExecution.id) {
      return;
    }

    // 1. Dobij trenutnu poziciju
    this.executionService.getTouristPosition().subscribe({
      next: (position) => {
        // 2. Pozovi backend check-progress endpoint
        this.executionService.checkProgress(this.tourExecution!.id!, {
          latitude: position.latitude,
          longitude: position.longitude
        }).subscribe({
          next: (response) => {
            console.log('Progress response:', response);
            
            // 3. Ažuriraj UI - Koristi SVE completed key points iz backend-a
            this.progressPercentage = response.progressPercentage;
            this.currentPosition = position;
            
            // Ažuriraj completed key points sa KOMPLETNOM listom iz backend-a
            if (response.allCompletedKeyPoints && response.allCompletedKeyPoints.length > 0) {
              this.completedKeyPoints = response.allCompletedKeyPoints;
            }
            
            // Ažuriraj sledeću tačku (uvek, ne samo kad je nova kompletirana)
            if (response.nextKeyPoint) {
              this.firstKeyPoint = response.nextKeyPoint;
              this.updateMapWithNewKeyPoint();
            } else {
              // Nema više tačaka - sve su kompletиrane
              this.firstKeyPoint = null;
            }
            
            // 4. Ako je tačka upravo kompletirana, prikaži alert
            if (response.keyPointCompleted && response.completedKeyPoint) {
              alert(`🎉 Secret Unlocked!\n\n${response.completedKeyPoint.keyPointName}\n\n${response.completedKeyPoint.unlockedSecret}`);
            }
          },
          error: (err) => {
            console.error('Error checking progress:', err);
          }
        });
      },
      error: (err) => {
        console.error('Error getting position:', err);
      }
    });
  }

  updateMapWithNewKeyPoint(): void {
    if (!this.routeMap || !this.firstKeyPoint) {
      return;
    }

    // Obriši stari routing control
    if (this.routingControl) {
      this.routeMap.removeControl(this.routingControl);
    }

    // Kreiraj novi routing ka sledećoj tački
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
    }).addTo(this.routeMap);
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
    // Zaustavi interval kada korisnik napusti stranicu
    if (this.progressCheckInterval) {
      clearInterval(this.progressCheckInterval);
    }
  }
}
