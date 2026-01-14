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
  pendingChallenges: ChallengeDto[] = [];
  activeTab: 'social' | 'pending' = 'social';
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
    this.loadPendingChallenges();
  }

  switchTab(tab: 'social' | 'pending'): void {
    this.activeTab = tab;
    this.error = '';
    this.message = '';
    
    if (tab === 'pending') {
      this.loadPendingChallenges();
    }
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

  loadPendingChallenges(): void {
    this.encountersService.getPendingApproval().subscribe({
      next: (challenges) => {
        this.pendingChallenges = challenges;
      },
      error: (err) => {
        console.error('Error loading pending challenges:', err);
        this.error = 'Error loading pending challenges.';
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

  onApprove(challenge: ChallengeDto): void {
    if (!challenge.id) return;

    if (!confirm(`Approve challenge "${challenge.title}"?`)) return;

    this.encountersService.approveChallenge(challenge.id).subscribe({
      next: (approved) => {
        this.message = `Challenge "${approved.title}" has been approved!`;
        this.pendingChallenges = this.pendingChallenges.filter(c => c.id !== challenge.id);
        
        this.snackBar.open('Challenge approved successfully!', 'Close', {
          duration: 3000
        });
        
        // Reload social encounters to show newly approved challenge
        if (approved.type === 'Social') {
          this.loadSocialEncounters();
        }
        
        setTimeout(() => this.message = '', 3000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to approve challenge.';
        this.snackBar.open(this.error, 'Close', {
          duration: 5000
        });
        setTimeout(() => this.error = '', 5000);
      }
    });
  }

  onReject(challenge: ChallengeDto): void {
    if (!challenge.id) return;

    const reason = prompt(`Reject challenge "${challenge.title}"?\n\nOptional: Enter reason for rejection:`);
    if (reason === null) return; // User clicked cancel

    this.encountersService.rejectChallenge(challenge.id).subscribe({
      next: (rejected) => {
        this.message = `Challenge "${rejected.title}" has been rejected.`;
        this.pendingChallenges = this.pendingChallenges.filter(c => c.id !== challenge.id);
        
        this.snackBar.open('Challenge rejected.', 'Close', {
          duration: 3000
        });
        
        setTimeout(() => this.message = '', 3000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to reject challenge.';
        this.snackBar.open(this.error, 'Close', {
          duration: 5000
        });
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