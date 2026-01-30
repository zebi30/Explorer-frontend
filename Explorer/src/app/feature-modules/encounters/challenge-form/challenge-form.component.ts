import { Component, EventEmitter, Input, OnInit, Output, OnChanges, SimpleChanges, AfterViewInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChallengeDto } from '../challenge.model';
import * as L from 'leaflet';

@Component({
  selector: 'app-challenge-form',
  templateUrl: './challenge-form.component.html',
  styleUrls: ['./challenge-form.component.css']
})
export class ChallengeFormComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
  @Input() challenge?: ChallengeDto;
  @Output() save = new EventEmitter<ChallengeDto>();
  @Output() cancel = new EventEmitter<void>();

  @Input() hideFields: string[] = [];


  @Output() imageSelected = new EventEmitter<File>();

  form!: FormGroup;
  errorMessage: string | null = null;
  selectedImage: File | null = null;
  imagePreview: string | null = null;

  statusOptions = ['Draft', 'Active', 'Archived'];
  typeOptions = ['Social', 'Location', 'Misc'];

  // Social encounter fields
  requiredPeople: number = 2;
  radiusMeters: number = 50;

  private map: L.Map | undefined;
  private marker: L.Marker | undefined;
  showMap: boolean = false;
  currentAddress: string = 'Loading address...';

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.initForm();
  }

  ngAfterViewInit(): void {
    // Initialize map after a short delay to ensure DOM is ready
    setTimeout(() => {
      this.initializeMap();
    }, 300);
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    // Reset selected image and preview when challenge input changes
    if (changes['challenge'] && !changes['challenge'].firstChange) {
      this.selectedImage = null;
      this.imagePreview = null;
      this.errorMessage = null;
      this.initForm();
    }
  }
  
  private initForm(): void {
    // Default to Novi Sad center if no coordinates provided
    const defaultLat = this.challenge?.latitude || 45.2671;
    const defaultLng = this.challenge?.longitude || 19.8335;

    this.form = this.fb.group({
      title: [this.challenge?.title || '', Validators.required],
      description: [this.challenge?.description || '', Validators.required],
      longitude: [defaultLng, Validators.required],
      latitude: [defaultLat, Validators.required],
      xp: [this.challenge?.xp || 0, [Validators.required, Validators.min(0)]],
      status: [this.challenge?.status || 'Draft', Validators.required],
      type: [this.challenge?.type || 'Social', Validators.required],
      imagePath: [this.challenge?.imagePath || ''],
      activationRadiusMeters: [this.challenge?.activationRadiusMeters || 50, [Validators.min(10), Validators.max(500)]],
      requiredPeople: [2, [Validators.min(2), Validators.max(100)]],
      socialRadiusMeters: [50, [Validators.min(10), Validators.max(500)]]
    });

    // Listen for manual coordinate changes
    this.form.get('latitude')?.valueChanges.subscribe(() => this.onCoordinatesChanged());
    this.form.get('longitude')?.valueChanges.subscribe(() => this.onCoordinatesChanged());

    // Set image preview if editing existing challenge with image
    console.log('Challenge received in form:', this.challenge);
    console.log('ImagePath value:', this.challenge?.imagePath);
    if (this.challenge?.imagePath) {
      this.imagePreview = this.challenge.imagePath;
      console.log('Setting imagePreview to:', this.imagePreview);
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      if (!file.type.match(/image\/(jpeg|jpg|png)/)) {
        this.errorMessage = 'Please select a valid image file (JPG or PNG)';
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Image size must be less than 5MB';
        return;
      }
      
      this.selectedImage = file;
      this.errorMessage = null;
      
      // Emit image immediately when selected
      this.imageSelected.emit(file);
      console.log('Image selected and emitted:', file.name);
      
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
    this.form.patchValue({ imagePath: '' });
    // Emit null to clear the image in parent component
    this.imageSelected.emit(null as any);
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.errorMessage = null;
      
      // Proveri da li je slika obavezna za Location tip
      const formValue = this.form.value;
      if (formValue.type === 'Location') {
        // Za Location tip, slika je obavezna
        if (!this.selectedImage && !this.challenge?.imagePath) {
          this.errorMessage = 'Image is required for Hidden Location challenges.';
          this.form.markAllAsTouched();
          return;
        }
      }
      
      console.log('ChallengeForm submit', { ...this.challenge, ...formValue });
      
      // No need to emit file here anymore - already emitted in onImageSelected
      const challengeData: any = { ...this.challenge, ...formValue };
      
      // Add social encounter specific data if type is Social
      if (formValue.type === 'Social') {
        challengeData.socialEncounter = {
          requiredPeople: formValue.requiredPeople,
          radiusMeters: formValue.socialRadiusMeters
        };
      }
      
      this.save.emit(challengeData);
    } else {
      this.errorMessage = 'Please fill the required fields.';
      this.form.markAllAsTouched();
      console.warn('ChallengeForm invalid', this.form.value, this.form.errors);
    }
  }

  private initializeMap(): void {
    const mapElement = document.getElementById('challengeMap');
    if (!mapElement) {
      console.log('Map element not found, will retry...');
      return;
    }

    if (this.map) {
      return; // Already initialized
    }

    const lat = this.form.get('latitude')?.value || 45.2671;
    const lng = this.form.get('longitude')?.value || 19.8335;

    this.map = L.map('challengeMap', {
      center: [lat, lng],
      zoom: 13
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    // Add click handler
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.onMapClick(e);
    });

    // Add initial marker
    this.updateMarker(lat, lng);
    
    // Load initial address
    this.reverseGeocode(lat, lng);
    
    this.showMap = true;
  }

  private onMapClick(e: L.LeafletMouseEvent): void {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;

    // Update form values
    this.form.patchValue({
      latitude: lat,
      longitude: lng
    });

    // Update marker
    this.updateMarker(lat, lng);
    
    // Fetch address
    this.reverseGeocode(lat, lng);
  }

  private updateMarker(lat: number, lng: number): void {
    if (!this.map) return;

    // Remove old marker
    if (this.marker) {
      this.map.removeLayer(this.marker);
    }

    // Create custom icon
    const icon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    // Add new marker
    this.marker = L.marker([lat, lng], { icon })
      .addTo(this.map)
      .bindPopup(`<strong>Challenge Location</strong><br>Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);

    // Center map on marker
    this.map.setView([lat, lng], this.map.getZoom());
  }

  private onCoordinatesChanged(): void {
    const lat = this.form.get('latitude')?.value;
    const lng = this.form.get('longitude')?.value;
    
    if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
      this.updateMarker(lat, lng);
      this.reverseGeocode(lat, lng);
    }
  }

  private reverseGeocode(lat: number, lon: number): void {
    this.currentAddress = 'Loading address...';
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
    
    fetch(url)
      .then(response => response.json())
      .then(data => {
        if (data.address) {
          const addr = data.address;
          const parts: string[] = [];
          
          // Street and number
          const street = addr.road || addr.street || '';
          const houseNumber = addr.house_number || '';
          if (street) {
            parts.push(houseNumber ? `${street} ${houseNumber}` : street);
          }
          
          // City
          const city = addr.city || addr.town || addr.village || addr.municipality || '';
          if (city) {
            parts.push(city);
          }
          
          // Country
          if (addr.country) {
            parts.push(addr.country);
          }
          
          this.currentAddress = parts.length > 0 ? parts.join(', ') : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
        } else {
          this.currentAddress = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
        }
      })
      .catch(error => {
        console.error('Reverse geocoding error:', error);
        this.currentAddress = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      });
  }
}
