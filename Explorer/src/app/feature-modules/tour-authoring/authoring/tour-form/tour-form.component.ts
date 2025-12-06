import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Tour, TourDifficulty, TourStatus } from '../model/tour.model';
import { TourAuthoringService } from '../../tour-authoring.service';

@Component({
  selector: 'xp-tour-form',
  templateUrl: './tour-form.component.html',
  styleUrls: ['./tour-form.component.css']
})
export class TourFormComponent implements OnInit {

  selectedTab: number = 0;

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

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      if (!isNaN(id)) {
        this.isEdit = true;
        this.tourId = id;
          this.service.getTour(id).subscribe({
            next: (t: Tour) => {
              if (t) {
                this.originalStatus = t.status;
                this.tourForm.patchValue({
                  name: t.name,
                  description: t.description,
                  difficulty: t.difficulty,
                  tags: (t.tags || []).join(', '),
                  price: t.price
                });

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
              }
            }
          });
      }
    }
  }

  private normalizeLoadedDurations(loaded: any): void {
    if (!loaded) return;

    if (Array.isArray(loaded.durations) && loaded.durations.length > 0) return;

    const candidates = ['durations', 'tourDurations', 'durationsInMinutes', 'durationsDto', 'travelDurations', 'durationsMinutes'];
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
              travelType: normalizeType(d.travelType ?? d.type ?? d.mode ?? d.travel),
              minutes: Number(d.minutes ?? d.duration ?? d.min ?? d.minutes ?? 0)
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
      if (this.tourForm.pristine) {
        this.router.navigate(['/author-tours']);
        return;
      }
      
      const loaded: any = (this as any).loadedTour;
      if (loaded && (loaded.distanceInKm !== undefined)) {
        (tour as any).distanceInKm = loaded.distanceInKm;
      }

    
      if (loaded && Array.isArray((loaded as any).durations) && (loaded as any).durations.length > 0) {
        (tour as any).durations = (loaded as any).durations;
      }

      tour.id = this.tourId;
      this.service.updateTour(tour).subscribe({
        next: () => { console.log('Tour updated', tour.id); this.router.navigate(['/author-tours']); },
        error: (err) => { console.error('Update failed', err); }
      });
    } else {
      this.service.addTour(tour).subscribe({
        next: (res) => { console.log('Tour created', res); this.router.navigate(['/author-tours']); },
        error: (err) => { console.error('Add failed', err); }
      });
    }
  }

  onCancel(): void {
    this.router.navigate(['/author-tours']);
  }

}
