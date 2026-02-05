import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { EncountersService } from '../encounters.service';
import { TouristXpProfile } from '../model/tourist-xp-profile.model';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-tourist-profile',
  templateUrl: './tourist-profile.component.html',
  styleUrls: ['./tourist-profile.component.css'],
})
export class TouristProfileComponent implements OnInit {
  profile: TouristXpProfile | null = null;
  loading = true;
  error: string | null = null;

  constructor(
    private encountersService: EncountersService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    
    // Refresh profile when navigating to this page
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url.includes('profile')) {
          console.log('🔄 Refreshing profile after navigation');
          this.loadProfile();
        }
      });
  }

  loadProfile(): void {
    this.loading = true;
    this.error = null;
    this.encountersService.getTouristProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load profile. Please try again later.';
        this.loading = false;
        console.error('Error loading profile:', err);
      },
    });
  }

  getProgressPercentage(): number {
    if (!this.profile) return 0;
    return (
      (this.profile.xpProgressInCurrentLevel /
        this.profile.xpRequiredForNextLevel) *
      100
    );
  }
}
