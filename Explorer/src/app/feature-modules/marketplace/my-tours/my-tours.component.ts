import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MarketplaceService } from '../marketplace.service';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { TourDifficulty } from '../../tour-authoring/authoring/model/tour.model';
import { TourStartConfirmationDialogComponent } from '../../tour-execution/tour-start-confirmation-dialog/tour-start-confirmation-dialog.component';

@Component({
  selector: 'app-my-tours',
  templateUrl: './my-tours.component.html',
  styleUrls: ['./my-tours.component.scss']
})
export class MyToursComponent implements OnInit {

  tours: Tour[] = [];
  filteredTours: Tour[] = [];
  loading = false;
  searchText = '';
  sortOption = 'name-asc';
  private readonly fallbackImages = [
    'assets/tours/Veneciji.jfif',
    'assets/tours/Indija.jfif',
    'assets/tours/Crkva.jpg'
  ];

  constructor(
    private marketplaceService: MarketplaceService,
    private router: Router,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.loadPurchasedTours();
  }

  getDifficulty(d: TourDifficulty | undefined | number): string {
    switch (d) {
      case TourDifficulty.Easy:
      case 0:
        return 'Easy';
      case TourDifficulty.Medium:
      case 1:
        return 'Medium';
      case TourDifficulty.Hard:
      case 2:
        return 'Hard';
      default:
        return '-';
    }
  }

  formatDuration(tour: Tour): string {
    const durations = tour.durations || [];
    const totalMinutes = durations.reduce((s, d) => s + (d?.minutes || 0), 0);
    if (totalMinutes && totalMinutes > 0) {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }

    // Fallback: estimate from distance (assume walking speed 5 km/h)
    if (tour.distanceInKm && tour.distanceInKm > 0) {
      const speedKmh = 5; // average walking speed
      const estimatedHours = tour.distanceInKm / speedKmh;
      const estimatedMinutes = Math.round(estimatedHours * 60);
      const h = Math.floor(estimatedMinutes / 60);
      const m = estimatedMinutes % 60;
      return h > 0 ? `${h}h ${m}m (est.)` : `${m}m (est.)`;
    }

    return '-';
  }

  loadPurchasedTours(): void {
    this.loading = true;
    this.marketplaceService.getPurchasedTours().subscribe({
      next: (result: Tour[]) => {
        this.tours = result || [];
        this.applyFilters();
      },
      error: (err: any) => {
        console.error('Error loading purchased tours', err);
        this.loading = false;
        this.filteredTours = [];
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value || '';
    this.searchText = value;
    this.applyFilters();
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value || 'name-asc';
    this.sortOption = value;
    this.applyFilters();
  }

  applyFilters(): void {
    const term = this.searchText.trim().toLowerCase();
    let filtered = [...this.tours];

    if (term) {
      filtered = filtered.filter((tour) => {
        const haystack = [
          tour.name,
          tour.description,
          ...(tour.tags || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(term);
      });
    }

    switch (this.sortOption) {
      case 'price-asc':
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price-desc':
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'name-asc':
      default:
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    this.filteredTours = filtered;
  }

  getTourImage(tour: Tour, index: number): string {
    // Prioritet: coverImage iz Tour modela
    if (tour.coverImage) {
      // Proveri da li počinje sa http, ako ne, dodaj apiRoot
      if (tour.coverImage.startsWith('http')) {
        return tour.coverImage;
      }
      // Ukloni trailing slash sa apiRoot pre spajanja
      const baseUrl = 'https://localhost:44333';
      return baseUrl + tour.coverImage;
    }

    // Fallback na ostale varijante
    const imageUrl =
      (tour as unknown as { imageUrl?: string }).imageUrl ||
      (tour as unknown as { thumbnailUrl?: string }).thumbnailUrl ||
      (tour as unknown as { coverImageUrl?: string }).coverImageUrl;

    if (imageUrl) {
      return imageUrl;
    }

    return this.fallbackImages[index % this.fallbackImages.length];
  }

  trackByTourId(index: number, tour: Tour): number | undefined {
    return tour.id ?? index;
  }

  onStartTour(tour: Tour): void {
    if (!tour.id) {
      return;
    }

    const dialogRef = this.dialog.open(TourStartConfirmationDialogComponent, {
      width: '400px',
      data: { tourName: tour.name }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.router.navigate(['/tour-start', tour.id]);
      }
    });
  }
}
