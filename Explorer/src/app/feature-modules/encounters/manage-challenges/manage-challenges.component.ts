import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { EncountersService } from '../encounters.service';
import { ChallengeFormDialogComponent } from '../challenge-form/challenge-form-dialog.component';

@Component({
  selector: 'app-manage-challenges',
  templateUrl: './manage-challenges.component.html',
  styleUrls: ['./manage-challenges.component.css']
})
export class ManageChallengesComponent implements OnInit {
  activeTab: 'misc' | 'social' | 'location' | 'approve' = 'misc';
  pendingCount = 0;

  constructor(
    private encountersService: EncountersService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadPendingCount();
  }

  switchTab(tab: 'misc' | 'social' | 'location' | 'approve'): void {
    this.activeTab = tab;
    if (tab === 'approve') {
      this.loadPendingCount();
    }
  }

  loadPendingCount(): void {
    this.encountersService.getPendingApproval().subscribe({
      next: (challenges) => {
        this.pendingCount = challenges.length;
      },
      error: (err) => {
        console.error('Error loading pending count:', err);
      }
    });
  }

  onApprovalChanged(): void {
    // Reload pending count when approval/rejection happens
    this.loadPendingCount();
  }

  openCreate(): void {
    const dialogRef = this.dialog.open(ChallengeFormDialogComponent, {
      width: '800px',
      maxHeight: '90vh',
      data: { challenge: undefined }
    });

    dialogRef.afterClosed().subscribe(() => {
      // Refresh the current tab after dialog closes
      this.switchTab(this.activeTab);
    });
  }
}
