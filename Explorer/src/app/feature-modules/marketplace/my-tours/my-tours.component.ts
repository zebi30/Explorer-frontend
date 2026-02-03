import { Component, OnInit } from '@angular/core';
import { MarketplaceService } from '../marketplace.service';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { TourDifficulty } from '../../tour-authoring/authoring/model/tour.model';

@Component({
  selector: 'app-my-tours',
  templateUrl: './my-tours.component.html',
  styleUrls: ['./my-tours.component.css']
})
export class MyToursComponent implements OnInit {

  tours: Tour[] = [];
  loading = false;

  constructor(private marketplaceService: MarketplaceService) { }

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
      },
      error: (err: any) => {
        console.error('Error loading purchased tours', err);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

}
