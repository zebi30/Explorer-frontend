import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { Tour, TourStatus, TourDifficulty } from '../model/tour.model';
import { TourAuthoringService } from '../../tour-authoring.service';

@Component({
  selector: 'xp-tour',
  templateUrl: './tour.component.html',
  styleUrls: ['./tour.component.css']
})
export class TourComponent implements OnInit {

  draftTours: Tour[] = [];
  confirmedTours: Tour[] = [];
  archivedTours: Tour[] = [];
  currentUserId: number = 0;

  constructor(private service: TourAuthoringService, private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    this.getTours();
    this.authService.user$.subscribe(u => this.currentUserId = u?.id || 0);
  }

  formatDifficulty(d: TourDifficulty | number): string {
    return (TourDifficulty as any)[d] ?? String(d);
  }

  getTours(): void {
    this.service.getTours().subscribe({
      next: (result: Tour[]) => {
        console.log('GET /authoring/tours response', result);
        this.draftTours = [];
        this.confirmedTours = [];
         this.archivedTours = [];
        (result || []).forEach(t => {
          if (t.status === TourStatus.Draft) {
            this.draftTours.push(t);
          } else if (t.status === TourStatus.Confirmed) {
            this.confirmedTours.push(t);
          } else if (t.status === TourStatus.Archived) { 
            this.archivedTours.push(t);
          }
        });
      },
      error: (err) => { console.error('Failed to load tours', err); }
    })
  }

  archiveTour(tourId: number): void {
    this.service.archive(tourId).subscribe({ 
      next: () => {
        this.getTours();
      },
      error: (err: any) => { 
        console.error('Error archiving tour:', err);
      }
    });
  }

  activateTour(tourId: number): void {
    this.service.activate(tourId).subscribe({ 
      next: () => {
        this.getTours();
      },
      error: (err: any) => { 
        console.error('Error activating tour:', err);
      }
    });
  }


  deleteTour(id: number): void {
    this.service.deleteTour(id).subscribe({ next: () => this.getTours() });
  }

  onEditClicked(t: Tour): void {
    this.router.navigate(['/author-tours', 'form', t.id]);
  }

  onAddClicked(): void {
    this.router.navigate(['/author-tours/form']);
  }

  confirmTour(t: Tour): void {
    this.service.publishTour(t).subscribe({
      next: () => { 
        this.getTours();
      },
      error: (err) => { 
        console.error('Publish failed:', err);
        alert('Failed to publish tour. Check requirements:\n- At least 2 Key Points\n- Valid Name, Description, Tags, Price');
      }
    });
  }

  isAuthor(t: Tour): boolean {
    return !!(t && typeof t.authorId === 'number' && t.authorId === this.currentUserId);
  }
}
