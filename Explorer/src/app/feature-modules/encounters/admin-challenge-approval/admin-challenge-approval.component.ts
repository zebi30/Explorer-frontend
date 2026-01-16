import { Component, OnInit } from '@angular/core';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';

@Component({
  selector: 'app-admin-challenge-approval',
  templateUrl: './admin-challenge-approval.component.html',
  styleUrls: ['./admin-challenge-approval.component.css'],
})
export class AdminChallengeApprovalComponent implements OnInit {
  pendingChallenges: ChallengeDto[] = [];
  loading = true;
  error: string | null = null;
  processingId: number | null = null;

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    this.loadPendingChallenges();
  }

  loadPendingChallenges(): void {
    this.loading = true;
    this.error = null;
    this.encountersService.getPendingApproval().subscribe({
      next: (challenges) => {
        console.log('Pending approval response:', challenges);
        console.log('Number of pending challenges:', challenges.length);
        this.pendingChallenges = challenges;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load pending challenges. Please try again.';
        this.loading = false;
        console.error('Error loading pending challenges:', err);
      },
    });
  }

  approveChallenge(challenge: ChallengeDto): void {
    if (!challenge.id || this.processingId !== null) return;

    if (
      !confirm(
        `Are you sure you want to approve "${challenge.title}"? It will become visible to all tourists.`
      )
    ) {
      return;
    }

    this.processingId = challenge.id;
    this.encountersService.approveChallenge(challenge.id).subscribe({
      next: () => {
        this.pendingChallenges = this.pendingChallenges.filter(
          (c) => c.id !== challenge.id
        );
        this.processingId = null;
      },
      error: (err) => {
        alert('Failed to approve challenge. Please try again.');
        this.processingId = null;
        console.error('Error approving challenge:', err);
      },
    });
  }

  rejectChallenge(challenge: ChallengeDto): void {
    if (!challenge.id || this.processingId !== null) return;

    if (
      !confirm(
        `Are you sure you want to reject "${challenge.title}"? It will be archived.`
      )
    ) {
      return;
    }

    this.processingId = challenge.id;
    this.encountersService.rejectChallenge(challenge.id).subscribe({
      next: () => {
        this.pendingChallenges = this.pendingChallenges.filter(
          (c) => c.id !== challenge.id
        );
        this.processingId = null;
      },
      error: (err) => {
        alert('Failed to reject challenge. Please try again.');
        this.processingId = null;
        console.error('Error rejecting challenge:', err);
      },
    });
  }

  isProcessing(challengeId: number): boolean {
    return this.processingId === challengeId;
  }
}
