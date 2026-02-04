import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { TouristXpProfile } from '../model/tourist-xp-profile.model';
import * as L from 'leaflet';

@Component({
  selector: 'app-tourist-challenge-form',
  templateUrl: './tourist-challenge-form.component.html',
  styleUrls: ['./tourist-challenge-form.component.css'],
})
export class TouristChallengeFormComponent implements OnInit, AfterViewInit, OnDestroy {
  challengeForm: FormGroup;
  profile: TouristXpProfile | null = null;
  loading = true;
  submitting = false;
  error: string | null = null;
  successMessage: string | null = null;
  currentLocation: { latitude: number; longitude: number } | null = null;
  selectedImage: File | null = null;
  imagePreview: string | null = null;

  private map: L.Map | undefined;
  private marker: L.Marker | undefined;
  showMap: boolean = false;
  currentAddress: string = 'Loading address...';

  constructor(
    private fb: FormBuilder,
    private encountersService: EncountersService,
    private router: Router
  ) {
    this.challengeForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
      latitude: [45.2671, [Validators.required]],
      longitude: [19.8335, [Validators.required]],
      xp: [50, [Validators.required, Validators.min(10), Validators.max(200)]],
      type: ['Misc', Validators.required],
      activationRadiusMeters: [50, [Validators.required, Validators.min(10), Validators.max(500)]],
      imagePath: [''],
      requiredPeople: [2, [Validators.min(2), Validators.max(100)]],
      socialRadiusMeters: [50, [Validators.min(10), Validators.max(500)]],
    });
  }

  ngOnInit(): void {
    this.loadProfile();
    this.getCurrentLocation();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initializeMap();
    }, 500);
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }

  loadProfile(): void {
    this.loading = true;
    this.encountersService.getTouristProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;
        if (!profile.canCreateEncounters) {
          this.error = `You must reach Level 10 to create encounters. You are currently Level ${profile.level}.`;
        }
      },
      error: (err) => {
        this.error = 'Failed to load profile. Please try again later.';
        this.loading = false;
        console.error('Error loading profile:', err);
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

  useCurrentLocation(): void {
    if (this.currentLocation) {
      this.challengeForm.patchValue({
        latitude: this.currentLocation.latitude,
        longitude: this.currentLocation.longitude,
      });
      
      // Update marker on map
      this.updateMarker(this.currentLocation.latitude, this.currentLocation.longitude);
      
      // Update address
      this.reverseGeocode(this.currentLocation.latitude, this.currentLocation.longitude).then(addr => {
        this.currentAddress = addr;
      });
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      if (!file.type.match(/image\/(jpeg|jpg|png)/)) {
        this.error = 'Please select a valid image file (JPG or PNG)';
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        this.error = 'Image size must be less than 5MB';
        return;
      }
      
      this.selectedImage = file;
      this.error = null;
      
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.imagePreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.selectedImage = null;
    this.imagePreview = null;
  }

  onSubmit(): void {
    if (this.challengeForm.invalid || !this.profile?.canCreateEncounters || (this.profile?.level ?? 0) < 10) {
      this.error = 'You must be at least Level 10 to create encounters.';
      return;
    }

    // Validate image for Location type
    if (this.challengeForm.value.type === 'Location' && !this.selectedImage) {
      this.error = 'Location challenges require an image to be uploaded';
      return;
    }

    this.submitting = true;
    this.error = null;
    this.successMessage = null;

    const formData = new FormData();
    formData.append('title', this.challengeForm.value.title);
    formData.append('description', this.challengeForm.value.description);
    formData.append('latitude', this.challengeForm.value.latitude.toString());
    formData.append('longitude', this.challengeForm.value.longitude.toString());
    formData.append('xp', this.challengeForm.value.xp.toString());
    formData.append('type', this.challengeForm.value.type);
    formData.append('status', 'Draft');
    
    if (this.challengeForm.value.type === 'Location') {
      formData.append('activationRadiusMeters', this.challengeForm.value.activationRadiusMeters.toString());
      if (this.selectedImage) {
        formData.append('image', this.selectedImage, this.selectedImage.name);
      }
    }

    if (this.challengeForm.value.type === 'Social') {
      formData.append('requiredPeople', this.challengeForm.value.requiredPeople.toString());
      formData.append('socialRadiusMeters', this.challengeForm.value.socialRadiusMeters.toString());
    }

    this.encountersService.createByTouristWithImage(formData).subscribe({
      next: (created) => this.handleSuccess(created),
      error: (err) => this.handleError(err)
    });
  }

  private handleSuccess(created: ChallengeDto): void {
    this.submitting = false;
    this.successMessage =
      'Challenge submitted successfully! It will be reviewed by an administrator before being published.';
    this.challengeForm.reset({ 
      xp: 50, 
      type: 'Misc', 
      activationRadiusMeters: 50, 
      imagePath: '',
      requiredPeople: 2,
      socialRadiusMeters: 50
    });
    this.selectedImage = null;
    this.imagePreview = null;
    setTimeout(() => {
      this.router.navigate(['/encounters']);
    }, 3000);
  }

  private handleError(err: any): void {
    this.submitting = false;
    if (err.error?.message) {
      this.error = err.error.message;
    } else {
      this.error = 'Failed to create challenge. Please try again.';
    }
    console.error('Error creating challenge:', err);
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

  private initializeMap(): void {
    const mapElement = document.getElementById('touristChallengeMap');
    if (!mapElement) {
      console.log('Map element not found, will retry...');
      return;
    }

    if (this.map) {
      return;
    }

    const lat = this.challengeForm.get('latitude')?.value || 45.2671;
    const lng = this.challengeForm.get('longitude')?.value || 19.8335;

    this.map = L.map('touristChallengeMap', {
      center: [lat, lng],
      zoom: 13
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.onMapClick(e);
    });

    this.updateMarker(lat, lng);
    
    // Load initial address
    this.reverseGeocode(lat, lng).then(addr => {
      this.currentAddress = addr;
    });
    
    this.showMap = true;
  }

  private onMapClick(e: L.LeafletMouseEvent): void {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;

    this.challengeForm.patchValue({
      latitude: lat,
      longitude: lng
    });

    this.updateMarker(lat, lng);
    
    // Update address
    this.reverseGeocode(lat, lng).then(addr => {
      this.currentAddress = addr;
    });
  }

  private updateMarker(lat: number, lng: number): void {
    if (!this.map) return;

    if (this.marker) {
      this.map.removeLayer(this.marker);
    }

    const icon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    this.marker = L.marker([lat, lng], { icon })
      .addTo(this.map)
      .bindPopup(`<strong>Challenge Location</strong><br>Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);

    this.map.setView([lat, lng], this.map.getZoom());
  }
}
