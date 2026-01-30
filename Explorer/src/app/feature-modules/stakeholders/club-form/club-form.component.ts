import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Club } from '../model/club.model';
import { forkJoin, of } from 'rxjs'; 

@Component({
  selector: 'xp-club-form',
  templateUrl: './club-form.component.html',
  styleUrls: ['./club-form.component.css']
})
export class ClubFormComponent implements OnInit {

  clubId: number | null = null;
  shouldEdit: boolean = false;
  
  selectedFiles: File[] = []; 
  previewUrls: string[] = []; 
  allImageUris: string[] = []; 
  
  existingClub: Club;

  clubForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    isActive: new FormControl(true)
  });

  constructor(
    private service: StakeholdersService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.clubId = Number(idParam);
      this.shouldEdit = true;
      this.loadClubDetails();
    }
  }

  loadClubDetails(): void {
    if (this.clubId) {
      this.service.getClub(this.clubId).subscribe({
        next: (result: Club) => {
          this.existingClub = result;
          this.allImageUris = [...result.imageUris]; 
          this.clubForm.patchValue({
            name: result.name,
            description: result.description,
            isActive: (result as any).isActive ?? true 
          });
        }
      });
    }
  }

  onFilesSelected(event: any): void {
    const files = Array.from(event.target.files) as File[];
    files.forEach(file => {
      this.selectedFiles.push(file);
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewUrls.push(e.target.result);
      };
      reader.readAsDataURL(file);
    });
  }

  removeExistingImage(index: number): void {
    this.allImageUris.splice(index, 1);
  }

  removeNewImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.previewUrls.splice(index, 1);
  }

  submit(): void {
    if (this.clubForm.invalid) return;

    if (this.selectedFiles.length > 0) {
      const uploadCalls = this.selectedFiles.map(file => this.service.uploadImage(file));

      forkJoin(uploadCalls).subscribe({
        next: (responses) => {
          const newUrls = responses.map(res => res.url);
          this.saveClub([...this.allImageUris, ...newUrls]);
        },
        error: () => alert('Failed to upload one or more images.')
      });
    } else {
      this.saveClub(this.allImageUris);
    }
  }

  private saveClub(imageUris: string[]): void {
    const club: Club = {
      id: this.clubId || undefined,
      name: this.clubForm.value.name || "",
      description: this.clubForm.value.description || "",
      imageUris: imageUris,
      ownerId: this.shouldEdit ? this.existingClub.ownerId : 0,
    };
    (club as any).isActive = this.clubForm.value.isActive;

    const request = this.shouldEdit ? this.service.updateClub(club) : this.service.addClub(club);
    request.subscribe({
      next: () => this.router.navigate(['/clubs']),
      error: (err) => alert(err.error || 'Error saving club.')
    });
  }
}