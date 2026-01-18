import { Component, OnInit } from '@angular/core';
import { EncountersService } from '../encounters.service';

@Component({
  selector: 'app-manage-challenges',
  templateUrl: './manage-challenges.component.html',
  styleUrls: ['./manage-challenges.component.css']
})
export class ManageChallengesComponent implements OnInit {
  activeTab: 'misc' | 'social' | 'location' | 'approve' = 'misc';
  pendingCount = 0;

  constructor(private encountersService: EncountersService) {}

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
}
