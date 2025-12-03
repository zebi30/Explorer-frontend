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
        (result || []).forEach(t => {
          if (t.status === TourStatus.Draft) {
            this.draftTours.push(t);
          } else {
            this.confirmedTours.push(t);
          }
        });
      },
      error: (err) => { console.error('Failed to load tours', err); }
    })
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
    t.status = TourStatus.Confirmed;
    this.service.updateTour(t).subscribe({
        next: (res) => { console.log('Confirmation success', res); this.getTours();},
        error: (err) => { console.error('Confirmation failed', err); }
      });
  }

  isAuthor(t: Tour): boolean {
    return !!(t && typeof t.authorId === 'number' && t.authorId === this.currentUserId);
  }

}
