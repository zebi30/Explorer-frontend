import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SocialEncounterService } from '../social-encounter/social-encounter.service';
import { EncountersService } from '../encounters.service';
import { SocialEncounterDto } from '../social-encounter/social-encounter.model';
import { ChallengeDto } from '../challenge.model';

interface SocialEncounterWithChallenge extends SocialEncounterDto {
  challengeName?: string;
}

@Component({
  selector: 'app-manage-social-encounters',
  templateUrl: './manage-social-encounters.component.html',
  styleUrls: ['./manage-social-encounters.component.css']
})
export class ManageSocialEncountersComponent implements OnInit {
  socialEncounters: SocialEncounterWithChallenge[] = [];
  loading = false;
  error = '';
  message = '';

  constructor(
    private socialEncounterService: SocialEncounterService,
    private encountersService: EncountersService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSocialEncounters();
  }

  loadSocialEncounters(): void {
    this.loading = true;
    this.error = '';
    this.socialEncounters = [];

    this.encountersService.getAllAdmin().subscribe({
      next: (challenges) => {
        const socialChallenges = challenges.filter(c => c.type === 'Social' && c.status === 'Active');
        
        if (socialChallenges.length === 0) {
          this.loading = false;
          return;
        }

        let processed = 0;
        socialChallenges.forEach(challenge => {
          if (challenge.id) {
            this.socialEncounterService.getSocialEncounterByChallengeId(challenge.id).subscribe({
              next: (encounter) => {
                const encounterWithName: SocialEncounterWithChallenge = {
                  ...encounter,
                  challengeName: challenge.title
                };
                this.socialEncounters.push(encounterWithName);
                processed++;
                if (processed === socialChallenges.length) {
                  this.loading = false;
                }
              },
              error: () => {
                processed++;
                if (processed === socialChallenges.length) {
                  this.loading = false;
                }
              }
            });
          }
        });
      },
      error: () => {
        this.error = 'Error loading social encounters.';
        this.loading = false;
      }
    });
  }

  onAdd(): void {
    this.router.navigate(['/administrator/social-encounters']);
  }

  onEdit(encounter: SocialEncounterDto): void {
    this.router.navigate(['/administrator/social-encounters', encounter.id]);
  }

  onDelete(id: number): void {
    if (!confirm('Are you sure you want to delete this Social Encounter?')) return;

    this.socialEncounterService.deleteSocialEncounter(id).subscribe({
      next: () => {
        this.message = 'Social Encounter deleted successfully!';
        this.socialEncounters = this.socialEncounters.filter(e => e.id !== id);
        this.snackBar.open('Social Encounter deleted!', 'Close', { duration: 3000 });
        setTimeout(() => this.message = '', 3000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Error deleting Social Encounter.';
        this.snackBar.open(this.error, 'Close', { duration: 5000 });
        setTimeout(() => this.error = '', 5000);
      }
    });
  }

  getTypeColor(type: string): string {
    switch (type) {
      case 'Social': return '#2196F3';
      case 'Location': return '#4CAF50';
      case 'Misc': return '#FF9800';
      default: return '#666';
    }
  }
}