import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { NotificationService } from 'src/app/shared/notification.service';

@Component({
  selector: 'app-admin-challenge-approval',
  templateUrl: './admin-challenge-approval.component.html',
  styleUrls: ['./admin-challenge-approval.component.css'],
})
export class AdminChallengeApprovalComponent implements OnInit {
  @Output() approvalChanged = new EventEmitter<void>();
  
  pendingChallenges: ChallengeDto[] = [];
  loading = true;
  error: string | null = null;
  processingId: number | null = null;

  constructor(
    private encountersService: EncountersService,
    private notificationService: NotificationService
  ) {}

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
        
        // Mark related notifications as read
        this.markChallengeNotificationsAsRead(challenge.id!);
        
        // Notify parent component
        this.approvalChanged.emit();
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
        
        // Mark related notifications as read
        this.markChallengeNotificationsAsRead(challenge.id!);
        
        // Notify parent component
        this.approvalChanged.emit();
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

  private markChallengeNotificationsAsRead(challengeId: number): void {
    // Get all unread notifications and mark the one related to this challenge as read
    this.notificationService.getUnreadNotifications().subscribe({
      next: (notifications) => {
        const relatedNotification = notifications.find(
          (n) => n.referenceId === challengeId
        );
        if (relatedNotification) {
          this.notificationService.markAsRead(relatedNotification.id).subscribe({
            next: () => {
              // Trigger notification bell refresh
              this.notificationService.triggerRefresh();
            }
          });
        }
      },
      error: (err) => {
        console.error('Error marking notification as read:', err);
      },
    });
  }
}
