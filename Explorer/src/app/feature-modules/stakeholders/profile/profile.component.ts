import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd, ActivationEnd } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/infrastructure/auth/auth.service'; 
import { SocialEncounterService } from '../../encounters/social-encounter/social-encounter.service';
import { TouristXpProfileDto } from '../../encounters/social-encounter/social-encounter.model';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

@Component({
  selector: 'xp-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit, OnDestroy {
  
  profile: UserProfileDto;
  isEditing: boolean = false;
  xpProfile?: TouristXpProfileDto; 
  isTourist = false;
  private destroy$ = new Subject<void>();

  constructor(
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar,
    private socialEncounterService: SocialEncounterService, 
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.getProfile();
    
    this.authService.user$.subscribe(user => {
      if (user?.role === 'tourist') {
        this.isTourist = true;
        this.loadXpProfile();
      }
    });
    
    // Reload XP profile when component becomes active (user navigates to profile)
    this.router.events
      .pipe(
        filter(event => event instanceof ActivationEnd && event.snapshot.component === ProfileComponent),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        console.log('Profile component activated - refreshing XP');
        if (this.isTourist) {
          this.loadXpProfile();
        }
      });
  }
  
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadXpProfile(): void {
    this.socialEncounterService.getProfile().subscribe({
      next: (xpProfile) => {
        this.xpProfile = xpProfile;
        console.log('XP Profile loaded:', xpProfile);
      },
      error: (err) => {
        console.error('Failed to load XP profile', err);
      }
    });
  }

  formatDate(timestamp: string): string {
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getProfile(): void {
    this.stakeholdersService.getProfile().subscribe({
      next: (profile: UserProfileDto) => {
        this.profile = profile;
      },
      error: (err) => {
        console.error('Failed to get profile', err);
      }
    });
  }

  onEdit(): void {
    this.isEditing = true;
  }

  onCancel(): void {
    this.isEditing = false;
    this.getProfile();
  }

  onSave(): void {
    this.stakeholdersService.updateProfile(this.profile).subscribe({
      next: (updatedProfile) => {
        this.profile = updatedProfile;
        this.isEditing = false;
        this.snackBar.open('Profile updated successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to update profile', err);
        this.snackBar.open('Failed to update profile.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    this.stakeholdersService.uploadImage(file).subscribe({
      next: (response) => {
        this.profile.profilePicture = response.url;
        this.snackBar.open('Image uploaded successfully!', 'Close', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Failed to upload image', err);
        this.snackBar.open('Failed to upload image.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  onCreateChallenge(): void {
    if (!this.xpProfile?.canCreateEncounters) {
      this.snackBar.open('You need to reach level 10 to create challenges!', 'Close', {
        duration: 3000,
      });
      return;
    }
    
    // Navigate to challenge creation
    this.router.navigate(['/tourist/create-challenge']);
  }
}