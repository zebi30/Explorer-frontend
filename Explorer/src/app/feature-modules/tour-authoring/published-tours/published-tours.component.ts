import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { PublishedToursService } from './published-tours.service';
import { PublishedTour } from '../model/published-tours.model';
import { StakeholdersService } from 'src/app/feature-modules/stakeholders/stakeholders.service';

@Component({
  selector: 'xp-published-tours',
  templateUrl: './published-tours.component.html',
  styleUrls: ['./published-tours.component.css']
})
export class PublishedToursComponent implements OnInit {

  publishedTours: PublishedTour[] = [];
  filteredTours: PublishedTour[] = [];
  savedTourIds: number[] = [];
  isLoading = true;
  errorMessage = '';

  selectedDifficulty = 'all';
  selectedPriceRange = 'all';
  selectedDiscountRange = 'all';
  searchQuery = '';
 

  constructor(
    private router: Router,
    private publishedToursService: PublishedToursService,
    private stakeholdersService: StakeholdersService
  ) {}

  ngOnInit(): void {
    this.loadPublishedTours();
  }

  loadPublishedTours(): void {
    this.isLoading = true;

    this.publishedToursService.getPublishedTours().subscribe({
      next: (tours: PublishedTour[]) => {
        this.publishedTours = tours;
        this.filteredTours = [...tours];
        this.publishedTours.forEach(tour => {
          if (tour.authorId) {
            this.stakeholdersService.getUser(tour.authorId).subscribe({
              next: (user: any) => {
                tour.authorName = user.username;
              },
              error: () => {
                tour.authorName = 'Unknown Author';
              }
            });
          }
        });
        this.publishedToursService.getSavedTours().subscribe({
          next: (savedTours: PublishedTour[]) => {
            this.savedTourIds = savedTours.map(t => t.id);
            this.isLoading = false;
          },
          error: () => { this.isLoading = false; }
        });
      },
      error: (error: any) => {
        console.error('Error loading tours:', error);
        this.errorMessage = 'Failed to load tours.';
        this.isLoading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredTours = this.publishedTours.filter(tour => {
      const matchesDifficulty =
        this.selectedDifficulty === 'all' ||
        tour.difficulty.toLowerCase() === this.selectedDifficulty;

      const matchesPrice =
        this.selectedPriceRange === 'all' ||
        this.checkPriceRange(this.getEffectivePrice(tour), this.selectedPriceRange);

    const matchesDiscount =
      this.selectedDiscountRange === 'all' ||
      this.checkDiscountRange(tour.discountPercent ?? 0, this.selectedDiscountRange);

      const matchesSearch =
        !this.searchQuery ||
        tour.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        tour.description.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        tour.tags.some(tag =>
          tag.toLowerCase().includes(this.searchQuery.toLowerCase())
        );

      return matchesDifficulty && matchesPrice && matchesDiscount && matchesSearch;
    });
  }

  checkPriceRange(price: number, range: string): boolean {
    switch (range) {
      case 'budget': return price < 50;
      case 'medium': return price >= 50 && price < 100;
      case 'premium': return price >= 100;
      default: return true;
    }
  }

  checkDiscountRange(discountPercent: number, range: string): boolean {
    switch (range) {
      case 'upTo10': return discountPercent > 0 && discountPercent <= 10;
      case 'upTo20': return discountPercent > 10 && discountPercent <= 20;
      case 'over30': return discountPercent > 30;
      default: return true;
    }
  }

  getEffectivePrice(tour: PublishedTour): number {
    return tour.discountedPrice ?? tour.price;
  }

  onDifficultyChange(value: string): void {
    this.selectedDifficulty = value;
    this.applyFilters();
  }

  onPriceRangeChange(value: string): void {
    this.selectedPriceRange = value;
    this.applyFilters();
  }

  onDiscountRangeChange(value: string): void {
    this.selectedDiscountRange = value;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  openTourDetails(tourId: number): void {
    this.router.navigate(['/published-tours', tourId]);
  }

  repostTour(tourId: number): void {
    this.router.navigate(['/stakeholders/profile'], { queryParams: { repostTourId: tourId } });
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  getDifficultyColor(difficulty: string): string {
    switch (difficulty.toLowerCase()) {
      case 'easy': return '#34d399';       // zeleno
      case 'moderate': return '#fbbf24';   // žuto
      case 'challenging': return '#f87171'; // crveno
      default: return '#94a3b8';            // sivo
    }
  }

  toggleBookmark(tourId: number, event: Event): void {
    event.stopPropagation();
    const isSaved = this.savedTourIds.includes(tourId);

    if (isSaved) {
      this.publishedToursService.removeBookmark(tourId).subscribe(() => {
        this.savedTourIds = this.savedTourIds.filter(id => id !== tourId);
      });
    } else {
      this.publishedToursService.bookmarkTour(tourId).subscribe(() => {
        this.savedTourIds.push(tourId);
      });
    }
  }

  isSaved(tourId: number): boolean {
    return this.savedTourIds.includes(tourId);
  }

  goToSavedTours(): void {
    this.router.navigate(['/saved-tours']);
  }

  goToAuthorProfile(authorId: number, event: Event): void {
    event.stopPropagation();
    this.router.navigate(['/user-profile', authorId]);
  }

}
