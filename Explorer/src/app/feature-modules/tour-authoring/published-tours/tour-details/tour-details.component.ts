import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PublishedToursService } from '../published-tours.service';
import { PublishedTour } from '../../model/published-tours.model';
import { KeyPointDto } from '../../model/tourist-tour.dto';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ShoppingCart } from '../../../marketplace/model/shopping-cart.model';
import { ShoppingCartService } from '../../../marketplace/shopping-cart.service';
import { Tour } from '../../authoring/model/tour.model';
import { StakeholdersService } from 'src/app/feature-modules/stakeholders/stakeholders.service';

interface Review {
  id: number;
  authorName: string;
  rating: number;
  text: string;
  date: Date;
  helpful: number;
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

  // Mock recenzije sa realističnim podacima
  comments: Review[] = [
    {
      id: 1,
      authorName: 'Marko Petrović',
      rating: 5,
      text: 'Neverovatno iskustvo! Vodič je bio veoma informativan i ljubazan. Preporučujem svima!',
      date: new Date('2024-11-15'),
      helpful: 12
    },
    {
      id: 2,
      authorName: 'Sarah Johnson',
      rating: 4,
      text: 'Great tour with beautiful views. Only downside was it was a bit crowded, but overall highly recommended!',
      date: new Date('2024-11-08'),
      helpful: 8
    },
    {
      id: 3,
      authorName: 'Ana Jovanović',
      rating: 5,
      text: 'Sjajno organizovana tura! Svaka preporuka za porodice sa decom. Deca su bila oduševljena!',
      date: new Date('2024-10-22'),
      helpful: 15
    },
    {
      id: 4,
      authorName: 'Michael Schmidt',
      rating: 4,
      text: 'Very interesting historical sites. The guide was knowledgeable. Would have liked more free time at each location.',
      date: new Date('2024-10-10'),
      helpful: 5
    },
    {
      id: 5,
      authorName: 'Jelena Nikolić',
      rating: 5,
      text: 'Najbolja tura koju sam ikada imala! Vodič poznaje svaki detalj i priča je fascinantna.',
      date: new Date('2024-09-28'),
      helpful: 20
    },
    {
      id: 6,
      authorName: 'David Brown',
      rating: 3,
      text: 'Good tour but a bit overpriced for what you get. The locations were nice though.',
      date: new Date('2024-09-15'),
      helpful: 3
    },
    {
      id: 7,
      authorName: 'Milica Stojanović',
      rating: 5,
      text: 'Odlična organizacija, preciznost i puno zanimljivih informacija. Vraćam se sigurno!',
      date: new Date('2024-08-30'),
      helpful: 10
    },
    {
      id: 8,
      authorName: 'Emma Wilson',
      rating: 4,
      text: 'Lovely experience! The scenery was breathtaking. Minor issue with timing but nothing major.',
      date: new Date('2024-08-12'),
      helpful: 7
    }
  ];

  savedTourIds: number[] = [];
  newCommentText = '';
  newCommentRating = 5;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private publishedToursService: PublishedToursService,
    private shoppingCartService: ShoppingCartService,
    private stakeholdersService: StakeholdersService,
    private snackBar: MatSnackBar 
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadTourDetails(id);
      this.loadSavedTourStatus();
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

  // Metoda za izračunavanje prosečne ocene
  getAverageRating(): number {
    if (this.comments.length === 0) return 0;
    const sum = this.comments.reduce((acc, comment) => acc + comment.rating, 0);
    return Math.round((sum / this.comments.length) * 10) / 10; // Zaokruženo na 1 decimalu
  }

  // Metoda za formatiranje ocene (npr. "4.5/5")
  getFormattedRating(): string {
    const avg = this.getAverageRating();
    return avg > 0 ? `${avg}/5` : 'No reviews yet';
  }

  // Metoda za kreiranje niza zvezdica (za prikazivanje u HTML-u)
  getStarArray(rating: number): boolean[] {
    return Array(5).fill(false).map((_, i) => i < Math.round(rating));
  }

  // Provera da li tura ima recenzije
  hasReviews(): boolean {
    return this.comments.length > 0;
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

  // Formatiranje datuma recenzije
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
    if (!this.newCommentText.trim()) return;

    this.comments.unshift({
      id: Date.now(),
      authorName: 'Anonymous',
      rating: this.newCommentRating,
      text: this.newCommentText,
      date: new Date(),
      helpful: 0
    });

    this.newCommentText = '';
    this.newCommentRating = 5;
  }

  // Povećanje broja korisnih glasova
  markAsHelpful(commentId: number): void {
    const comment = this.comments.find(c => c.id === commentId);
    if (comment) {
      comment.helpful++;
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