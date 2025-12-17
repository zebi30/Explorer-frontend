import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PublishedToursService } from '../published-tours.service';
import { PublishedTour } from '../../model/published-tours.model';
import { KeyPointDto } from '../../model/tourist-tour.dto';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ShoppingCart } from '../../../marketplace/model/shopping-cart.model';
import { ShoppingCartService } from '../../../marketplace/shopping-cart.service';
import { Tour } from '../../authoring/model/tour.model';

@Component({
  selector: 'xp-tour-details',
  templateUrl: './tour-details.component.html',
  styleUrls: ['./tour-details.component.css']
})
export class TourDetailsComponent implements OnInit {

  tourDetails: PublishedTour | null = null;
  isLoading = true;
  selectedKeyPoint: KeyPointDto | null = null;
  shoppingCart: ShoppingCart | null = null;

  // mock komentari (dok nema backend)
  comments = [
    { id: 1, authorName: 'John Doe', rating: 5, text: 'Great tour!', helpful: 0 }
  ];

  newCommentText = '';
  newCommentRating = 5;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private publishedToursService: PublishedToursService,
    private shoppingCartService: ShoppingCartService, 
    private snackBar: MatSnackBar 
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadTourDetails(id);
    }
    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });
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
    if (this.tourDetails?.id) {
      if (this.shoppingCart && this.shoppingCart.items.some(item => item.tourId === this.tourDetails!.id)) {
        this.snackBar.open(
        'Tura je već u korpi!',
        'Zatvori',
        { duration: 3000 }
        );
        return;
      }

      this.shoppingCartService.addToCart(this.tourDetails.id).subscribe({
        next: () => {
            this.snackBar.open(
            'Tura je dodata u korpu!',
            'Zatvori',
            { duration: 3000 }
          );
        },
        error: (err: any) => {
          const errorMessage = err.error && typeof err.error === 'string' ? err.error : 'An unexpected error occurred.';
          if (errorMessage.includes('Tour is already in the cart.')) {
            alert('Tura je već u korpi!');
          } else {
            alert(`Greška: ${errorMessage}`);
          }
        }
      });
    }
  }

  contactAuthor(): void {
    console.log('Contact author:', this.tourDetails?.authorName);
  }
}
