import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Tour, TourDifficulty, TourStatus } from '../model/tour.model';
import { TourAuthoringService } from '../../tour-authoring.service';
import { resolveImageUrl } from 'src/app/shared/utils/image-utils';

@Component({
  selector: 'xp-tour-form',
  templateUrl: './tour-form.component.html',
  styleUrls: ['./tour-form.component.css']
})
export class TourFormComponent implements OnInit {

  selectedTab: number = 0;
  selectedFile: File | null = null;
  imagePreview: string | null = null;
  imageRemoved: boolean = false;

  tourForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl(''),
    difficulty: new FormControl(TourDifficulty.Easy, [Validators.required]),
    tags: new FormControl(''),
    price: new FormControl(0, [Validators.required])
  });

  difficulties = [
    { value: TourDifficulty.Easy, label: 'Easy' },
    { value: TourDifficulty.Medium, label: 'Medium' },
    { value: TourDifficulty.Hard, label: 'Hard' }
  ];
  isEdit: boolean = false;
  tourId?: number;
  originalStatus?: TourStatus;

  constructor(
    private service: TourAuthoringService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  get nameControl(): FormControl | null {
    return this.tourForm.get('name') as FormControl | null;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;

    const id = Number(idParam);
    if (isNaN(id)) return;

    this.isEdit = true;
    this.tourId = id;

    this.service.getTour(id).subscribe({
      next: (t: Tour) => {
        if (!t) return;

        console.log('Loaded tour from backend:', t);
        console.log('CoverImage from backend:', t.coverImage);
        
        // Normalize status to ensure it's a number (TourStatus enum)
        this.originalStatus = this.normalizeStatus(t.status);
        console.log('Original status (normalized):', this.originalStatus, 'TourStatus.Confirmed:', TourStatus.Confirmed);
        
        this.tourForm.patchValue({
          name: t.name,
          description: t.description,
          difficulty: t.difficulty,
          tags: (t.tags || []).join(', '),
          price: t.price
        });

        // Učitaj sliku ako postoji
        if (t.coverImage) {
          console.log('Processing coverImage:', t.coverImage);
          const resolved = resolveImageUrl(t.coverImage, '');
          this.imagePreview = resolved || null;
          console.log('ImagePreview set to:', this.imagePreview);
          this.imageRemoved = false;
        } else {
          console.log('No coverImage in tour object');
          this.imagePreview = null;
        }

        (this as any).loadedTour = t;
        this.normalizeLoadedDurations((this as any).loadedTour);

        if ((this.service as any).tourUpdates$) {
          (this.service as any).tourUpdates$.subscribe((updated: any) => {
            if (updated && updated.id === id) {
              (this as any).loadedTour = updated;
              this.normalizeLoadedDurations((this as any).loadedTour);
            }
          });
        }
      },
      error: () => {  }
    });
  }

  onCancel(): void {
    this.router.navigate(['/author-tours']);
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      this.selectedFile = file;
      this.imageRemoved = false;
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.selectedFile = null;
    this.imagePreview = null;
    this.imageRemoved = true;
  }
  
  private normalizeLoadedDurations(loaded: any): void {
    if (!loaded) return;

    if (Array.isArray(loaded.durations) && loaded.durations.length > 0) return;

    const candidates = ['durations', 'duration'];
    for (const key of candidates) {
      const val = loaded[key];
      if (Array.isArray(val) && val.length > 0) {
        try {
          const normalized = val.map((d: any) => {
            const normalizeType = (t: any): number => {
              if (typeof t === 'number' && !isNaN(t)) return Number(t);
              const s = String(t).toUpperCase();
              if (s === 'WALK' || s === '0') return 0;
              if (s === 'BIKE' || s === '1') return 1;
              if (s === 'CAR' || s === '2') return 2;
              return 0;
            };
            return {
              travelType: normalizeType(d.travelType),
              minutes: Number(d.minutes)
            };
          });
          loaded.durations = normalized;
          return;
        } catch (e) {
        }
      }
    }
  }


  onSave(): void {
    const form = this.tourForm.value;
    const statusToUse = this.isEdit ? (this.originalStatus ?? TourStatus.Draft) : TourStatus.Draft;
    const tour: Tour = {
      name: form.name || '',
      description: form.description || '',
      difficulty: form.difficulty ?? TourDifficulty.Easy,
      status: statusToUse,
      tags: (form.tags || '').split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0),
      price: Number(form.price) || 0
    };

    if (this.isEdit && this.tourId) {
      const loaded: any = (this as any).loadedTour;
      if (loaded && (loaded.distanceInKm !== undefined)) {
        (tour as any).distanceInKm = loaded.distanceInKm;
      }
      if (loaded && Array.isArray((loaded as any).durations) && (loaded as any).durations.length > 0) {
        (tour as any).durations = (loaded as any).durations;
      }
      tour.id = this.tourId;

      // Ako ima nova slika
      if (this.selectedFile) {
        console.log('Uploading new image...');
        this.service.uploadFile(this.selectedFile).subscribe({
          next: (imageUrl) => {
            console.log('Image uploaded:', imageUrl);
            tour.coverImage = imageUrl;
            this.service.updateTour(tour).subscribe({
              next: () => { 
                console.log('Tour updated with new image');
                this.router.navigate(['/author-tours']); 
              },
              error: (err) => { console.error('Update failed', err); }
            });
          },
          error: (err) => { console.error('Image upload failed', err); }
        });
      } else if (this.imageRemoved) {
        // Ukloni sliku
        tour.coverImage = null as any;
        console.log('Removing image');
        this.service.updateTour(tour).subscribe({
          next: () => { 
            console.log('Tour updated, image removed');
            this.router.navigate(['/author-tours']); 
          },
          error: (err) => { console.error('Update failed', err); }
        });
      } else {
        // Zadrži postojeću sliku
        if (loaded && loaded.coverImage) {
          tour.coverImage = loaded.coverImage;
          console.log('Keeping existing image:', tour.coverImage);
        }
        this.service.updateTour(tour).subscribe({
          next: () => { 
            console.log('Tour updated');
            this.router.navigate(['/author-tours']); 
          },
          error: (err) => { console.error('Update failed', err); }
        });
      }
    } else {
      // Nova tura
      if (this.selectedFile) {
        console.log('Creating tour with image...');
        this.service.uploadFile(this.selectedFile).subscribe({
          next: (imageUrl) => {
            console.log('Image uploaded:', imageUrl);
            tour.coverImage = imageUrl;
            this.service.addTour(tour).subscribe({
              next: () => { 
                console.log('Tour created with image');
                this.router.navigate(['/author-tours']); 
              },
              error: (err) => { console.error('Add failed', err); }
            });
          },
          error: (err) => { console.error('Image upload failed', err); }
        });
      } else {
        console.log('Creating tour without image...');
        this.service.addTour(tour).subscribe({
          next: () => { 
            console.log('Tour created');
            this.router.navigate(['/author-tours']); 
          },
          error: (err) => { console.error('Add failed', err); }
        });
      }
    }
  }

  private normalizeStatus(status: TourStatus | string | number): TourStatus {
    if (typeof status === 'number') return status as TourStatus;
    const s = String(status).toUpperCase();
    if (s === 'DRAFT') return TourStatus.Draft;
    if (s === 'CONFIRMED') return TourStatus.Confirmed;
    if (s === 'ARCHIVED') return TourStatus.Archived;
    return TourStatus.Draft;
  }

}

