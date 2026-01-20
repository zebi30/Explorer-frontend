import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { EncountersService } from '../encounters.service';
import { ChallengeFormDialogComponent } from '../challenge-form/challenge-form-dialog.component';
import { ChallengeDto } from '../challenge.model';
import { SocialEncounterService } from '../social-encounter/social-encounter.service';
import { SocialEncounterDto } from '../social-encounter/social-encounter.model';
import { ChallengeListComponent } from '../challenge-list/challenge-list.component';

@Component({
  selector: 'app-manage-challenges',
  templateUrl: './manage-challenges.component.html',
  styleUrls: ['./manage-challenges.component.css']
})
export class ManageChallengesComponent implements OnInit {
  activeTab: 'misc' | 'social' | 'location' | 'approve' = 'misc';
  pendingCount = 0;
  selectedFile: File | null = null;
  saving = false;

  @ViewChild('miscList') miscList?: ChallengeListComponent;
  @ViewChild('socialList') socialList?: ChallengeListComponent;
  @ViewChild('locationList') locationList?: ChallengeListComponent;

  constructor(
    private encountersService: EncountersService,
    private socialEncounterService: SocialEncounterService,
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

    dialogRef.componentInstance.save.subscribe((ch: ChallengeDto) => {
      this.onSave(ch);
    });
    
    dialogRef.componentInstance.imageSelected.subscribe((file: File) => {
      this.onImageSelected(file);
    });

    dialogRef.afterClosed().subscribe(() => {
      // Refresh the current tab after dialog closes
      this.selectedFile = null;
      this.switchTab(this.activeTab);
    });
  }

  onImageSelected(file: File): void {
    console.log('Image selected:', file.name);
    this.selectedFile = file;
  }

  onSave(ch: ChallengeDto): void {
    console.log('ManageChallenges.onSave called with', ch);
    console.log('Selected file:', this.selectedFile);
    this.saving = true;
    
    // Create FormData
    const formData = new FormData();
    formData.append('title', ch.title);
    formData.append('description', ch.description);
    formData.append('latitude', Number(ch.latitude).toFixed(6).replace(',', '.'));
    formData.append('longitude', Number(ch.longitude).toFixed(6).replace(',', '.'));
    formData.append('xp', ch.xp.toString());
    formData.append('type', ch.type);
    formData.append('status', ch.status);
    if (ch.activationRadiusMeters) {
      formData.append('activationRadiusMeters', ch.activationRadiusMeters.toString());
    }
    
    // Add image if selected
    if (this.selectedFile) {
      formData.append('image', this.selectedFile, this.selectedFile.name);
    }
    
    // Log FormData contents
    console.log('=== FormData Contents ===');
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });
    console.log('=========================');

    if (ch.id) {
      // Update existing challenge
      this.encountersService.updateWithImage(ch.id, formData).subscribe({
        next: (updated) => {
          this.saving = false;
          console.log('Challenge updated successfully');
          this.selectedFile = null;
          this.refreshCurrentList();
        },
        error: (err) => {
          this.saving = false;
          console.error('Update challenge error', err);
          console.error('Error details:', err.error);
        }
      });
    } else {
      // Create new challenge
      console.log('Calling EncountersService.createWithImage');
      this.encountersService.createWithImage(formData).subscribe({
        next: (created) => {
          console.log('Create response', created);
          
          // If Social type, create social encounter configuration
          if (ch.type === 'Social' && created.id && (ch as any).socialEncounter) {
            const socialData: SocialEncounterDto = {
              challengeId: created.id,
              requiredPeople: (ch as any).socialEncounter.requiredPeople,
              radiusMeters: (ch as any).socialEncounter.radiusMeters
            };
            
            this.socialEncounterService.createSocialEncounter(socialData).subscribe({
              next: () => {
                this.saving = false;
                console.log('Social Challenge created successfully');
                this.selectedFile = null;
                this.refreshCurrentList();
              },
              error: (err) => {
                console.error('Social encounter creation error', err);
                this.saving = false;
                this.selectedFile = null;
                this.refreshCurrentList();
              }
            });
          } else {
            this.saving = false;
            console.log('Challenge created successfully');
            this.selectedFile = null;
            this.refreshCurrentList();
          }
        },
        error: (err) => {
          console.error('Create challenge error', err);
          console.error('Error details:', err.error);
          this.saving = false;
        }
      });
    }
  }

  private refreshCurrentList(): void {
    // Refresh the appropriate list based on active tab
    setTimeout(() => {
      switch (this.activeTab) {
        case 'misc':
          this.miscList?.fetchChallenges();
          break;
        case 'social':
          this.socialList?.fetchChallenges();
          break;
        case 'location':
          this.locationList?.fetchChallenges();
          break;
      }
    }, 100);
  }
}
