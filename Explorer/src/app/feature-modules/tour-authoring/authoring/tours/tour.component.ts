import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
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

  pageSize: number = 6;
  draftPage: number = 1;
  confirmedPage: number = 1;
  archivedPage: number = 1;

  constructor(
    private service: TourAuthoringService, 
    private router: Router, 
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.getTours();
    this.authService.user$.subscribe(u => this.currentUserId = u?.id || 0);
  }

  getTours(): void {
    this.service.getTours().subscribe({
      next: (result: Tour[]) => {
        console.log('Tours loaded:', result.length);
        console.log('Tours data with keyPoints:', result);
        
        this.draftTours = [];
        this.confirmedTours = [];
        this.archivedTours = [];

        this.draftPage = 1;
        this.confirmedPage = 1;
        this.archivedPage = 1;

        (result || []).forEach(t => {
          console.log(`Tour "${t.name}": keyPoints = ${t.keyPoints?.length || 0}`);
          const normalized = {
            ...t,
            status: this.normalizeStatus(t.status),
            difficulty: this.normalizeDifficulty(t.difficulty)
          } as Tour;
          if (normalized.status === TourStatus.Draft) {
            this.draftTours.push(normalized);
          } else if (normalized.status === TourStatus.Confirmed) {
            this.confirmedTours.push(normalized);
          } else if (normalized.status === TourStatus.Archived) {
            this.archivedTours.push(normalized);
          }
        });
      },
      error: (err) => { console.error('Failed to load tours', err); }
    });
  }

  formatDifficulty(d: TourDifficulty | number): string {
    return (TourDifficulty as any)[d] ?? String(d);
  }

  private normalizeStatus(status: TourStatus | string | number): TourStatus {
    if (typeof status === 'number') return status as TourStatus;
    const s = String(status).toUpperCase();
    if (s === 'DRAFT') return TourStatus.Draft;
    if (s === 'CONFIRMED') return TourStatus.Confirmed;
    if (s === 'ARCHIVED') return TourStatus.Archived;
    return TourStatus.Draft;
  }

  private normalizeDifficulty(difficulty: TourDifficulty | string | number): TourDifficulty {
    if (typeof difficulty === 'number') return difficulty as TourDifficulty;
    const d = String(difficulty).toUpperCase();
    if (d === 'EASY') return TourDifficulty.Easy;
    if (d === 'MEDIUM') return TourDifficulty.Medium;
    if (d === 'HARD') return TourDifficulty.Hard;
    return TourDifficulty.Easy;
  }

  archiveTour(tourId: number): void {
    this.service.archive(tourId).subscribe({ 
      next: () => this.getTours(),
      error: (err: any) => console.error('Error archiving tour:', err)
    });
  }

  activateTour(tourId: number): void {
    this.service.activate(tourId).subscribe({ 
      next: () => this.getTours(),
      error: (err: any) => console.error('Error activating tour:', err)
    });
  }

  deleteTour(id: number): void {
    if(confirm('Are you sure you want to delete this tour?')) {
      this.service.deleteTour(id).subscribe({ next: () => this.getTours() });
    }
  }

  confirmTour(t: Tour): void {
    // Validation before publishing
    if (!t.keyPoints || t.keyPoints.length === 0) {
      alert('Cannot publish tour:\nTour must have at least one key point before publishing.');
      return;
    }

    if (!confirm(`Are you sure you want to publish the tour "${t.name}"?`)) {
      return;
    }

    this.service.publishTour(t).subscribe({
      next: () => { 
        this.getTours();
        alert(`Success! Tour "${t.name}" has been published successfully.`);
      },
      error: (err) => { 
        console.error('Publish failed:', err);

        let errorMessage = 'Failed to publish tour.';
        
        if (err.error && err.error.message) {
          errorMessage = err.error.message;
        } else if (typeof err.error === 'string') {
          errorMessage = err.error;
        }

        alert('Cannot publish tour:\n' + errorMessage);
      }
    });
  }

  onEditClicked(t: Tour): void {
    this.router.navigate(['/author-tours', 'form', t.id]);
  }

  goToTourDetails(id: number | undefined): void {
    if (!id) return;
    this.router.navigate(['/author-tours', id]);
  }

  onAddClicked(): void {
    this.router.navigate(['/author-tours/form']);
  }

  repostTour(tourId: number): void {
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostTourId: tourId } });
  }

  isAuthor(t: Tour): boolean {
    return !!(t && typeof t.authorId === 'number' && t.authorId === this.currentUserId);
  }

  getPaginatedTours(tours: Tour[], currentPage: number): Tour[] {
    const startIndex = (currentPage - 1) * this.pageSize;
    return tours.slice(startIndex, startIndex + this.pageSize);
  }

  getTotalPages(tours: Tour[]): number {
    return Math.ceil(tours.length / this.pageSize) || 1;
  }

  changePage(tab: string, delta: number): void {
    if (tab === 'draft') {
      const newPage = this.draftPage + delta;
      if (newPage > 0 && newPage <= this.getTotalPages(this.draftTours)) this.draftPage = newPage;
    } 
    else if (tab === 'confirmed') {
      const newPage = this.confirmedPage + delta;
      if (newPage > 0 && newPage <= this.getTotalPages(this.confirmedTours)) this.confirmedPage = newPage;
    } 
    else if (tab === 'archived') {
      const newPage = this.archivedPage + delta;
      if (newPage > 0 && newPage <= this.getTotalPages(this.archivedTours)) this.archivedPage = newPage;
    }
  }
}
