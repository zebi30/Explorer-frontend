import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PublishedToursService } from '../published-tours.service';
import { TourReviewService } from '../../../tour-execution/tour-review.service';
import { TourReview } from '../../../tour-execution/model/tour-review.model';
import { PublishedTour } from '../../model/published-tours.model';
import { KeyPointDto } from '../../model/tourist-tour.dto';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ShoppingCart } from '../../../marketplace/model/shopping-cart.model';
import { ShoppingCartService } from '../../../marketplace/shopping-cart.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { StakeholdersService } from 'src/app/feature-modules/stakeholders/stakeholders.service';

interface Review {
  id: number;
  authorName: string;
  userId: number;
  rating: number;
  text: string;
  date: Date;
  helpful: number;
  pictureUrl?: string;
  completedPercent: number;
  hasMarkedHelpful?: boolean;
}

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
  currentUserRole: string = '';
  isAuthenticated = false;

  comments: Review[] = [];
  isLoadingReviews = true;

  savedTourIds: number[] = [];
  newCommentText = '';
  newCommentRating = 5;
  currentUserId: number = 0;
  currentUsername: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private publishedToursService: PublishedToursService,
    private tourReviewService: TourReviewService,
    private shoppingCartService: ShoppingCartService,
    private authService: AuthService,
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    
    // Dobavi trenutnog korisnika
    const user = this.authService.user$.getValue();
    this.currentUserId = user?.id || 0;
    this.currentUsername = user?.username || '';
    this.currentUserRole = (user?.role || '').toLowerCase();
    this.isAuthenticated = !!user?.username;

    if (id) {
      this.loadTourDetails(id);
      this.loadSavedTourStatus();
      this.loadTourReviews(id);
    }

    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });
  }

  loadTourDetails(tourId: number): void {
    this.isLoading = true;

    const tours$ = this.currentUserRole === 'tourist'
      ? this.publishedToursService.getPublishedTours()
      : this.publishedToursService.getPublicPublishedTours();

    tours$.subscribe({
      next: (tours) => {
        this.tourDetails = tours.find(t => t.id === tourId) || null;
        if (this.tourDetails && this.tourDetails.authorId) {
          this.stakeholdersService.getUser(this.tourDetails.authorId).subscribe({
            next: (user: any) => {
              if (this.tourDetails) this.tourDetails.authorName = user.username;
            },
            error: () => {
              if (this.tourDetails) this.tourDetails.authorName = 'Unknown Author';
            }
          });
        }
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadTourReviews(tourId: number): void {
  this.isLoadingReviews = true;

  this.tourReviewService.getReviewsByTour(tourId).subscribe({
    next: (reviews: TourReview[]) => {
      this.comments = reviews.map(r => ({
        id: r.id || 0,
        authorName: this.getDisplayName(r.userId, r.userName), 
        userId: r.userId,
        rating: r.rating,
        text: r.comment || '',
        date: r.createdAt ? new Date(r.createdAt) : new Date(),
        helpful: r.helpfulCount || 0,  // DODANO: Koristi iz response-a
        pictureUrl: r.pictureUrl,
        completedPercent: r.completedPercent,
        hasMarkedHelpful: false
      }));
      this.isLoadingReviews = false;
    },
    error: (err) => {
      console.error('Error loading reviews:', err);
      this.comments = [];
      this.isLoadingReviews = false;
    }
  });
}

  // Privremena funkcija - idealno bi bilo da backend vraća i ime korisnika
 getDisplayName(userId: number, userName?: string): string {
  if (userId === this.currentUserId) {
    return this.currentUsername || 'You';
  }
  
  if (userName && userName !== 'Anonymous' && userName.trim() !== '') {
    return userName;
  }
  
  return `User ${userId}`;
}

  getAverageRating(): number {
    if (this.comments.length === 0) return 0;
    const sum = this.comments.reduce((acc, comment) => acc + comment.rating, 0);
    return Math.round((sum / this.comments.length) * 10) / 10;
  }

  getFormattedRating(): string {
    const avg = this.getAverageRating();
    return avg > 0 ? `${avg}/5` : 'No reviews yet';
  }

  getStarArray(rating: number): boolean[] {
    return Array(5).fill(false).map((_, i) => i < Math.round(rating));
  }

  hasReviews(): boolean {
    return this.comments.length > 0;
  }

  get canBookTour(): boolean {
    return this.isAuthenticated && this.currentUserRole === 'tourist';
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

  formatReviewDate(date: Date): string {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return date.toLocaleDateString('sr-RS');
  }

  submitComment(): void {
    if (!this.newCommentText.trim()) {
      this.snackBar.open('Please write a comment', 'Close', { duration: 3000 });
      return;
    }

    if (!this.currentUserId) {
      this.snackBar.open('You must be logged in to leave a review', 'Close', { duration: 3000 });
      return;
    }

    if (!this.tourDetails?.id) {
      return;
    }

    const newReview: TourReview = {
      userId: this.currentUserId,
      tourId: this.tourDetails.id,
      rating: this.newCommentRating,
      comment: this.newCommentText,
      completedPercent: 100, // Možeš dodati input za ovo
      pictureUrl: '' // Možeš dodati upload slike
    };

    this.tourReviewService.createReview(newReview).subscribe({
      next: (createdReview) => {
        this.snackBar.open('Review submitted successfully!', 'Close', { duration: 3000 });
        
        // Dodaj novi review u listu
        this.comments.unshift({
          id: createdReview.id || Date.now(),
          authorName: this.currentUsername || 'You',
          userId: this.currentUserId,
          rating: createdReview.rating,
          text: createdReview.comment || '',
          date: new Date(),
          helpful: createdReview.helpfulCount || 0,  // DODANO
          pictureUrl: createdReview.pictureUrl,
          completedPercent: createdReview.completedPercent,
          hasMarkedHelpful: false
        });

        // Resetuj formu
        this.newCommentText = '';
        this.newCommentRating = 5;
      },
      error: (err) => {
        console.error('Error submitting review:', err);
        this.snackBar.open('Error submitting review. Please try again.', 'Close', { duration: 3000 });
      }
    });
  }

  markAsHelpful(commentId: number): void {
    const comment = this.comments.find(c => c.id === commentId);
    if (!comment) return;

    if (comment.hasMarkedHelpful) {
      // Ukloni glas
      this.tourReviewService.removeHelpful(commentId).subscribe({
        next: (response) => {
          comment.helpful = response.helpfulCount;
          comment.hasMarkedHelpful = false;
        },
        error: (err) => {
          console.error('Error removing helpful vote:', err);
        }
      });
    } else {
      // Dodaj glas
      this.tourReviewService.markAsHelpful(commentId).subscribe({
        next: (response) => {
          comment.helpful = response.helpfulCount;
          comment.hasMarkedHelpful = true;
        },
        error: (err) => {
          if (err.status === 409) {
            // Već glasao - možda toggle ili samo postavi
            comment.hasMarkedHelpful = true;
          } else {
            console.error('Error marking as helpful:', err);
          }
        }
      });
    }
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
            this.snackBar.open('Tura je već u korpi!', 'Zatvori', { duration: 3000 });
          } else {
            this.snackBar.open(`Greška: ${errorMessage}`, 'Zatvori', { duration: 3000 });
          }
        }
      });
    }
  }
 
  contactAuthor(): void {
    console.log('Contact author:', this.tourDetails?.authorName);
  }
  
  loadSavedTourStatus(): void {
    this.publishedToursService.getSavedTours().subscribe(tours => {
      this.savedTourIds = tours.map(t => t.id);
    });
  }

  isSaved(tourId: number): boolean {
    return this.savedTourIds.includes(tourId);
  }

  toggleBookmark(tourId: number): void {
    if (this.isSaved(tourId)) {
      this.publishedToursService.removeBookmark(tourId).subscribe({
        next: () => {
          this.savedTourIds = this.savedTourIds.filter(id => id !== tourId);
          this.snackBar.open('Removed from saved tours', 'Close', { duration: 2000 });
        }
      });
    } else {
      this.publishedToursService.bookmarkTour(tourId).subscribe({
        next: () => {
          this.savedTourIds.push(tourId);
          this.snackBar.open('Added to saved tours!', 'Close', { duration: 2000 });
        }
      });
    }
  }

  repostTour(tourId: number | undefined): void {
    if (!tourId) return;
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostTourId: tourId } });
  }

  goToAuthorProfile(authorId: number | undefined): void {
    if (authorId) {
      this.router.navigate(['/user-profile', authorId]);
    }
  }
}