import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { TouristXpProfile } from '../model/tourist-xp-profile.model';

@Component({
  selector: 'app-tourist-challenge-form',
  templateUrl: './tourist-challenge-form.component.html',
  styleUrls: ['./tourist-challenge-form.component.css'],
})
export class TouristChallengeFormComponent implements OnInit {
  challengeForm: FormGroup;
  profile: TouristXpProfile | null = null;
  loading = true;
  submitting = false;
  error: string | null = null;
  successMessage: string | null = null;
  currentLocation: { latitude: number; longitude: number } | null = null;
  selectedImage: File | null = null;
  imagePreview: string | null = null;

  constructor(
    private fb: FormBuilder,
    private encountersService: EncountersService,
    private router: Router
  ) {
    this.challengeForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
      latitude: ['', [Validators.required]],
      longitude: ['', [Validators.required]],
      xp: [50, [Validators.required, Validators.min(10), Validators.max(200)]],
      type: ['Misc', Validators.required],
      activationRadiusMeters: [50, [Validators.required, Validators.min(10), Validators.max(500)]],
      imagePath: [''],
    });
  }

  ngOnInit(): void {
    this.loadProfile();
    this.getCurrentLocation();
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

    this.encountersService.createByTouristWithImage(formData).subscribe({
      next: (created) => this.handleSuccess(created),
      error: (err) => this.handleError(err)
    });
  }

  private handleSuccess(created: ChallengeDto): void {
    this.submitting = false;
    this.successMessage =
      'Challenge submitted successfully! It will be reviewed by an administrator before being published.';
    this.challengeForm.reset({ xp: 50, type: 'Misc', activationRadiusMeters: 50, imagePath: '' });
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
}
