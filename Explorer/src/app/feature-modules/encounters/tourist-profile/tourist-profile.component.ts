import { Component, OnInit } from '@angular/core';
import { EncountersService } from '../encounters.service';
import { TouristXpProfile } from '../model/tourist-xp-profile.model';

@Component({
  selector: 'app-tourist-profile',
  templateUrl: './tourist-profile.component.html',
  styleUrls: ['./tourist-profile.component.css'],
})
export class TouristProfileComponent implements OnInit {
  profile: TouristXpProfile | null = null;
  loading = true;
  error: string | null = null;

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    this.loadProfile();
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
