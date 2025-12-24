import { Component, Input, OnInit } from '@angular/core';
import { ChallengeDto } from '../challenge.model';
import { EncountersService } from '../encounters.service';

@Component({
  selector: 'app-challenge-details',
  templateUrl: './challenge-details.component.html',
  styleUrls: ['./challenge-details.component.css']
})
export class ChallengeDetailsComponent implements OnInit {
  @Input() challengeId?: number;
  challenge?: ChallengeDto;
  loading = false;
  error = '';

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    if (this.challengeId) {
      this.fetchChallenge();
    }
  }

  fetchChallenge(): void {
    if (!this.challengeId) return;
    this.loading = true;
    this.encountersService.getById(this.challengeId).subscribe({
      next: (data) => {
        this.challenge = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Error loading challenge.';
        this.loading = false;
      }
    });
  }
}
