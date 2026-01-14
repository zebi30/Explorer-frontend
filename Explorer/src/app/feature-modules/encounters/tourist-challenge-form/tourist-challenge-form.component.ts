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

  onSubmit(): void {
    if (this.challengeForm.invalid || !this.profile?.canCreateEncounters || (this.profile?.level ?? 0) < 10) {
      this.error = 'You must be at least Level 10 to create encounters.';
      return;
    }

    this.submitting = true;
    this.error = null;
    this.successMessage = null;

    const challenge: ChallengeDto = {
      title: this.challengeForm.value.title,
      description: this.challengeForm.value.description,
      latitude: parseFloat(this.challengeForm.value.latitude),
      longitude: parseFloat(this.challengeForm.value.longitude),
      xp: parseInt(this.challengeForm.value.xp),
      type: this.challengeForm.value.type,
      status: 'Draft', // Will be set by backend
    };

    this.encountersService.createByTourist(challenge).subscribe({
      next: (created) => {
        this.submitting = false;
        this.successMessage =
          'Challenge submitted successfully! It will be reviewed by an administrator before being published.';
        this.challengeForm.reset({ xp: 50, type: 'Misc' });
        setTimeout(() => {
          this.router.navigate(['/encounters']);
        }, 3000);
      },
      error: (err) => {
        this.submitting = false;
        if (err.error?.message) {
          this.error = err.error.message;
        } else {
          this.error = 'Failed to create challenge. Please try again.';
        }
        console.error('Error creating challenge:', err);
      },
    });
  }
}
