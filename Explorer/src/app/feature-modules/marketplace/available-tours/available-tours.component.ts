import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Tour, TourStatus } from '../../tour-authoring/authoring/model/tour.model';
import { MarketplaceService } from '../marketplace.service';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { ShoppingCartService } from '../shopping-cart.service';
import { ShoppingCart } from '../model/shopping-cart.model';
import { TouristPreferencesApiService } from 'src/app/shared/tourist-preferences-api.service';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';
import { TouristPreferencesDto } from 'src/app/shared/model/tourist-preferences.model';

@Component({
  selector: 'app-available-tours',
  templateUrl: './available-tours.component.html',
  styleUrls: ['./available-tours.component.css']
})
export class AvailableToursComponent implements OnInit {

  tours: Tour[] = [];
  allTours: Tour[] = [];
  page: number = 1;
  pageSize: number = 10;
  shoppingCart: ShoppingCart | null = null;
  applyPreferencesControl = new FormControl(false);

  constructor(
    private marketplaceService: MarketplaceService,
    private shoppingCartService: ShoppingCartService,
    private preferencesApi: TouristPreferencesApiService,
    private notifier: NotificationUiService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.loadTours();
    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });

    this.applyPreferencesControl.valueChanges.subscribe(value => {
      if (value) {
        this.applyPreferences();
      } else {
        this.tours = [...this.allTours];
      }
    });

    const applyFromQuery = this.route.snapshot.queryParamMap.get('applyPreferences') === 'true';
    if (applyFromQuery) {
      this.applyPreferencesControl.setValue(true, { emitEvent: false });
    }
  }

  loadTours(): void {
    this.marketplaceService.getTours(this.page, this.pageSize).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        return of({ results: [], totalCount: 0 } as PagedResults<Tour>);
      })
    ).subscribe(result => {
      this.allTours = result.results || [];
      if (this.applyPreferencesControl.value) {
        this.applyPreferences();
      } else {
        this.tours = [...this.allTours];
      }
    });
  }

  addToCart(tour: Tour): void {
    if (tour.id) {
      if (this.shoppingCart && this.shoppingCart.items.some(item => item.tourId === tour.id)) {
        this.notifier.info('Tura je vec u korpi.');
        return;
      }

      this.shoppingCartService.addToCart(tour.id).pipe(
        catchError(error => {
          this.notifier.handleHttpError(error);
          return of(null);
        })
      ).subscribe(result => {
        if (result !== null) {
          this.notifier.success('Tura dodata u korpu!');
        }
      });
    }
  }

  isTourConfirmed(tour: Tour): boolean {
    return tour.status === TourStatus.Confirmed;
  }

  private applyPreferences(): void {
    this.preferencesApi.getMyPreferences().pipe(
      catchError(error => {
        if (error?.status === 404) {
          this.notifier.info('Popuni preference da bismo primenili filter.');
        } else {
          this.notifier.handleHttpError(error);
        }
        this.applyPreferencesControl.setValue(false, { emitEvent: false });
        return of(null);
      })
    ).subscribe(preferences => {
      if (!preferences) {
        this.tours = [...this.allTours];
        return;
      }
      this.tours = this.filterToursByPreferences(this.allTours, preferences);
    });
  }

  private filterToursByPreferences(tours: Tour[], preferences: TouristPreferencesDto): Tour[] {
    const difficulty = preferences.difficulty;
    const tags = preferences.tags || [];
    const ratings = preferences.transportRatings;
    const allowedTravelTypes = ratings
      ? Object.entries(ratings)
          .filter(([, value]) => value > 0)
          .map(([key]) => key.toUpperCase())
      : [];

    return tours.filter(tour => {
      const matchesDifficulty = difficulty === null || difficulty === undefined ? true : tour.difficulty === difficulty;
      const matchesTags = tags.length === 0 ? true : tour.tags?.some(tag => tags.includes(tag));
      const matchesTransport = allowedTravelTypes.length === 0
        ? true
        : !tour.durations?.length
          ? true
          : tour.durations.some(duration => allowedTravelTypes.includes(duration.travelType));
      return matchesDifficulty && matchesTags && matchesTransport;
    });
  }
}
