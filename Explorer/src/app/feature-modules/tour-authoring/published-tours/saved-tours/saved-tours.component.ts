import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { PublishedToursService } from '../published-tours.service';
import { PublishedTour } from '../../model/published-tours.model';

@Component({
  selector: 'xp-saved-tours',
  templateUrl: './saved-tours.component.html',
  styleUrls: ['./saved-tours.component.css']
})
export class SavedToursComponent implements OnInit {
  savedTours: PublishedTour[] = [];
  isLoading = true;

  constructor(
    private router: Router,
    private publishedToursService: PublishedToursService
  ) {}

  ngOnInit(): void {
    this.loadSavedTours();
  }

  loadSavedTours(): void {
    this.isLoading = true;
    this.publishedToursService.getSavedTours().subscribe({
      next: (tours: PublishedTour[]) => {
        this.savedTours = tours;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  removeBookmark(tourId: number, event: Event): void {
    event.stopPropagation();
    this.publishedToursService.removeBookmark(tourId).subscribe({
      next: () => {
        this.savedTours = this.savedTours.filter(t => t.id !== tourId);
      }
    });
  }

  openTourDetails(tourId: number): void {
    this.router.navigate(['/published-tours', tourId]);
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  getDifficultyColor(difficulty: string): string {
    switch (difficulty.toLowerCase()) {
      case 'easy': return '#34d399';
      case 'moderate': return '#fbbf24';
      case 'challenging': return '#f87171';
      default: return '#94a3b8';
    }
  }
}