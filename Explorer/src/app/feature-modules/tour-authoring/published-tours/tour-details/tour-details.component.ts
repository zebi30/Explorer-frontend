import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PublishedToursService } from '../published-tours.service';
import { PublishedTour } from '../../model/published-tours.model';
import { KeyPointDto } from '../../model/tourist-tour.dto';

@Component({
  selector: 'xp-tour-details',
  templateUrl: './tour-details.component.html',
  styleUrls: ['./tour-details.component.css']
})
export class TourDetailsComponent implements OnInit {

  tourDetails: PublishedTour | null = null;
  isLoading = true;
  selectedKeyPoint: KeyPointDto | null = null;

  // mock komentari (dok nema backend)
  comments = [
    { id: 1, authorName: 'John Doe', rating: 5, text: 'Great tour!', helpful: 0 }
  ];

  newCommentText = '';
  newCommentRating = 5;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private publishedToursService: PublishedToursService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadTourDetails(id);
    }
  }

  loadTourDetails(tourId: number): void {
    this.isLoading = true;

    this.publishedToursService.getPublishedTours().subscribe({
      next: (tours) => {
        this.tourDetails = tours.find(t => t.id === tourId) || null;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/published-tours']);
  }

  selectKeyPoint(keyPoint: KeyPointDto): void {
    this.selectedKeyPoint =
      this.selectedKeyPoint?.id === keyPoint.id ? null : keyPoint;
  }

  getDifficultyColor(difficulty: string): string {
    switch (difficulty.toLowerCase()) {
      case 'easy': return '#10b981';
      case 'moderate': return '#f59e0b';
      case 'challenging': return '#ef4444';
      default: return '#6b7280';
    }
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  submitComment(): void {
    if (!this.newCommentText.trim()) return;

    this.comments.push({
      id: Date.now(),
      authorName: 'Anonymous',
      rating: this.newCommentRating,
      text: this.newCommentText,
      helpful: 0
    });

    this.newCommentText = '';
    this.newCommentRating = 5;
  }

  bookTour(): void {
    console.log('Booking tour:', this.tourDetails?.id);
  }

  contactAuthor(): void {
    console.log('Contact author:', this.tourDetails?.authorName);
  }
}
