import { Component, OnInit, Input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { EncountersService } from '../encounters.service';
import { ChallengeDto } from '../challenge.model';
import { ChallengeFormDialogComponent } from '../challenge-form/challenge-form-dialog.component';
import { SocialEncounterService } from '../social-encounter/social-encounter.service';
import { SocialEncounterDto } from '../social-encounter/social-encounter.model';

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
  selectedFile: File | null = null;
  creating = false;
  editing = false;
  showingDetails = false;
  saving = false;
  message = '';

  constructor(
    private encountersService: EncountersService,
    private socialEncounterService: SocialEncounterService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.fetchChallenges();
  }

  fetchChallenges(): void {
    this.loading = true;
    if (this.admin) {
      this.encountersService.getAllAdmin().subscribe({
        next: (data) => {
          console.log('fetchChallenges (admin) returned', data?.length, data);
          console.log('Challenge statuses:', data.map(c => ({ id: c.id, title: c.title, status: c.status })));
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
      this.closePanels();
    });
  }

  openEdit(challenge: ChallengeDto): void {
    const dialogRef = this.dialog.open(ChallengeFormDialogComponent, {
      width: '800px',
      maxHeight: '90vh',
      data: { challenge: { ...challenge } }
    });

    dialogRef.componentInstance.save.subscribe((ch: ChallengeDto) => {
      this.onSave(ch);
    });
    
    dialogRef.componentInstance.imageSelected.subscribe((file: File) => {
      this.onImageSelected(file);
    });
    
    dialogRef.afterClosed().subscribe(() => {
      this.closePanels();
    });
  }

  openDetails(challenge: ChallengeDto): void {
    this.selectedChallenge = challenge;
    this.showingDetails = true;
    this.editing = false;
    this.creating = false;
  }

  closePanels(): void {
    this.selectedChallenge = undefined;
    this.selectedFile = null;
    this.creating = false;
    this.editing = false;
    this.showingDetails = false;
    this.message = '';
  }

  onImageSelected(file: File): void {
    console.log('Image selected:', file.name);
    this.selectedFile = file;
  }

  onSave(ch: ChallengeDto): void {
    console.log('ChallengeList.onSave called with', ch);
    console.log('Raw coordinates:', { lat: ch.latitude, lng: ch.longitude, latType: typeof ch.latitude, lngType: typeof ch.longitude });
    console.log('Selected file:', this.selectedFile);
    this.saving = true;
    this.message = 'Saving...';
    
    // Location type ALWAYS requires FormData (with or without image)
    if (ch.type === 'Location' && !ch.id) {
      const formData = new FormData();
      formData.append('title', ch.title);
      formData.append('description', ch.description);
      
      // Convert coordinates to string with period separator
      const lat = Number(ch.latitude).toFixed(6).replace(',', '.');
      const lng = Number(ch.longitude).toFixed(6).replace(',', '.');
      
      console.log('Converted coordinates:', { lat, lng });
      
      formData.append('latitude', lat);
      formData.append('longitude', lng);
      formData.append('xp', ch.xp.toString());
      formData.append('type', ch.type);
      formData.append('status', ch.status);
      if (ch.activationRadiusMeters) {
        formData.append('activationRadiusMeters', ch.activationRadiusMeters.toString());
      }
      
      // Add image only if selected
      if (this.selectedFile) {
        formData.append('image', this.selectedFile, this.selectedFile.name);
      }
      
      // Log all FormData contents
      console.log('=== FormData Contents (CREATE) ===');
      formData.forEach((value, key) => {
        console.log(`${key}:`, value);
      });
      console.log('=========================');

      this.encountersService.createWithImage(formData).subscribe({
        next: (created) => {
          this.saving = false;
          this.message = 'Challenge created successfully.';
          this.closePanels();
          this.fetchChallenges();
        },
        error: (err) => {
          this.saving = false;
          this.message = 'Error creating challenge.';
          console.error('Create error', err);
          console.error('Error details:', err.error);
        }
      });
      return;
    }
    
    // If file is selected for update, use FormData
    if (this.selectedFile && ch.type === 'Location') {
      const formData = new FormData();
      formData.append('title', ch.title);
      formData.append('description', ch.description);
      
      // Convert coordinates to string with period separator
      const lat = Number(ch.latitude).toFixed(6).replace(',', '.');
      const lng = Number(ch.longitude).toFixed(6).replace(',', '.');
      
      console.log('Converted coordinates:', { lat, lng });
      console.log('Is valid number?', { lat: !isNaN(Number(lat)), lng: !isNaN(Number(lng)) });
      
      formData.append('latitude', lat);
      formData.append('longitude', lng);
      formData.append('xp', ch.xp.toString());
      formData.append('type', ch.type);
      formData.append('status', ch.status);
      if (ch.activationRadiusMeters) {
        formData.append('activationRadiusMeters', ch.activationRadiusMeters.toString());
      }
      formData.append('image', this.selectedFile, this.selectedFile.name);
      
      // Log all FormData contents
      console.log('=== FormData Contents ===');
      formData.forEach((value, key) => {
        console.log(`${key}:`, value);
      });
      console.log('=========================');

      if (ch.id) {
        // Update with file
        this.encountersService.updateWithImage(ch.id, formData).subscribe({
          next: (updated) => {
            this.saving = false;
            this.message = 'Challenge updated successfully.';
            this.closePanels();
            this.fetchChallenges();
          },
          error: (err) => {
            this.saving = false;
            this.message = 'Error updating challenge.';
            console.error('Update error', err);
            console.error('Error details:', err.error);
            console.error('Error message:', err.error?.message || err.message);
          }
        });
      } else {
        // Create with image
        this.encountersService.createWithImage(formData).subscribe({
          next: (created) => {
            this.saving = false;
            this.message = 'Challenge created successfully.';
            this.closePanels();
            this.fetchChallenges();
          },
          error: (err) => {
            this.saving = false;
            this.message = 'Error creating challenge.';
            console.error('Create error', err);
            console.error('Error details:', err.error);
          }
        });
      }
      return;
    }
    
    // Update Location challenge without new image - still use FormData (backend requires it)
    if (ch.type === 'Location' && ch.id) {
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
      // No image file appended
      
      console.log('Updating Location without new image using FormData');
      
      this.encountersService.updateWithImage(ch.id, formData).subscribe({
        next: () => {
          this.saving = false;
          this.message = 'Challenge updated successfully.';
          this.closePanels();
          this.fetchChallenges();
        },
        error: (err) => {
          this.saving = false;
          this.message = 'Error updating challenge.';
          console.error('Update challenge error', err);
          console.error('Error details:', err.error);
        }
      });
      return;
    }
    
    // Normal save without file (non-Location types)
    // Use FormData for all types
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
    
    if (ch.id) {
      this.encountersService.updateWithImage(ch.id, formData).subscribe({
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
      console.log('Calling EncountersService.createWithImage', ch);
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
                this.message = 'Social Challenge created successfully.';
                this.closePanels();
                this.fetchChallenges();
              },
              error: (err) => {
                console.error('Social encounter creation error', err);
                this.saving = false;
                this.message = 'Challenge created but social encounter configuration failed.';
                this.closePanels();
                this.fetchChallenges();
              }
            });
          } else {
            this.saving = false;
            this.message = 'Challenge created successfully.';
            this.closePanels();
            this.fetchChallenges();
          }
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
