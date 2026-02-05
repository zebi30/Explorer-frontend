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
    console.log('🔄 Loading tourist profile...');
    this.encountersService.getTouristProfile().subscribe({
      next: (profile) => {
        console.log('✅ XP Profile loaded:', profile);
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
    
    // Calculate XP in current level
    const xpInLevel = this.profile.xpProgressInCurrentLevel > 0 
      ? this.profile.xpProgressInCurrentLevel 
      : (this.profile.xpRequiredForNextLevel - this.profile.xpNeededForNextLevel);
    
    return (xpInLevel / this.profile.xpRequiredForNextLevel) * 100;
  }

  getXpInCurrentLevel(): number {
    if (!this.profile) return 0;
    
    console.log('🔍 XP Debug:', {
      xpProgressInCurrentLevel: this.profile.xpProgressInCurrentLevel,
      xpRequiredForNextLevel: this.profile.xpRequiredForNextLevel,
      xpNeededForNextLevel: this.profile.xpNeededForNextLevel,
      calculation: this.profile.xpRequiredForNextLevel - this.profile.xpNeededForNextLevel
    });
    
    // If backend returns it correctly, use it
    if (this.profile.xpProgressInCurrentLevel && this.profile.xpProgressInCurrentLevel > 0) {
      return this.profile.xpProgressInCurrentLevel;
    }
    
    // Otherwise calculate: required - needed = current progress in level
    if (this.profile.xpNeededForNextLevel !== undefined && this.profile.xpRequiredForNextLevel !== undefined) {
      return this.profile.xpRequiredForNextLevel - this.profile.xpNeededForNextLevel;
    }
    
    return 0;
  }
}
