import { Component, OnInit, Input } from '@angular/core';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';

@Component({
  selector: 'app-challenge-list',
  templateUrl: './challenge-list.component.html',
  styleUrls: ['./challenge-list.component.css']
})
export class ChallengeListComponent implements OnInit {
  @Input() admin = false;
  @Input() filterType?: string;
  challenges: ChallengeDto[] = [];
  loading = false;
  error = '';
  selectedChallenge?: ChallengeDto;
  creating = false;
  editing = false;
  showingDetails = false;
  saving = false;
  message = '';

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    this.fetchChallenges();
  }

  fetchChallenges(): void {
    this.loading = true;
    if (this.admin) {
      this.encountersService.getAllAdmin().subscribe({
        next: (data) => {
          console.log('fetchChallenges (admin) returned', data?.length, data);
          // Filter by type if filterType is provided
          if (this.filterType) {
            this.challenges = data.filter(c => c.type === this.filterType);
          } else {
            this.challenges = data;
          }
          this.loading = false;
        },
        error: (err) => {
          console.error('fetchChallenges (admin) error', err);
          this.error = 'Error loading challenges (admin).';
          this.loading = false;
        }
      });
    } else {
      this.encountersService.getAll().subscribe({
        next: (data) => {
          console.log('fetchChallenges returned', data?.length, data);
          this.challenges = data;
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Error loading challenges.';
          this.loading = false;
        }
      });
    }
  }

  openCreate(): void {
    this.selectedChallenge = undefined;
    this.creating = true;
    this.editing = false;
    this.showingDetails = false;
    this.message = '';
  }

  openEdit(challenge: ChallengeDto): void {
    this.selectedChallenge = { ...challenge };
    this.editing = true;
    this.creating = false;
    this.showingDetails = false;
    this.message = '';
  }

  openDetails(challenge: ChallengeDto): void {
    this.selectedChallenge = challenge;
    this.showingDetails = true;
    this.editing = false;
    this.creating = false;
  }

  closePanels(): void {
    this.selectedChallenge = undefined;
    this.creating = false;
    this.editing = false;
    this.showingDetails = false;
    this.message = '';
  }

  onSave(ch: ChallengeDto): void {
    console.log('ChallengeList.onSave called with', ch);
    this.saving = true;
    this.message = 'Saving...';
    if (ch.id) {
      this.encountersService.update(ch.id, ch).subscribe({
          next: (updated) => {
            this.saving = false;
            this.message = 'Challenge updated successfully.';
            this.closePanels();
            this.fetchChallenges();
          },
          error: (err) => {
            console.error('Update challenge error', err);
            this.saving = false;
            this.message = err?.error?.message || err?.message || 'Error saving changes.';
          }
      });
    } else {
      console.log('Calling EncountersService.create', ch);
      this.encountersService.create(ch).subscribe({
        next: (created) => {
          console.log('Create response', created);
            this.saving = false;
            this.message = 'Challenge created successfully.';
          this.closePanels();
          this.fetchChallenges();
        },
        error: (err) => {
          console.error('Create challenge error', err);
          this.saving = false;
            this.message = err?.error?.message || err?.message || 'Error adding challenge.';
        }
      });
    }
  }

  onDelete(id?: number): void {
    if (!id) return;
    const ok = confirm('Are you sure you want to delete this challenge?');
    if (!ok) return;
    this.encountersService.delete(id).subscribe({
      next: () => {
        this.message = 'Challenge deleted.';
        this.fetchChallenges();
      },
      error: () => {
        this.message = 'Error deleting challenge.';
      }
    });
  }
}
