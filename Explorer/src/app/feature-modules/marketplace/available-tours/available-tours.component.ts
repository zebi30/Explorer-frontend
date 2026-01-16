import { Component, OnInit } from '@angular/core';
import { Tour, TourStatus } from '../../tour-authoring/authoring/model/tour.model';
import { MarketplaceService } from '../marketplace.service';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { ShoppingCartService } from '../shopping-cart.service';
import { ShoppingCart } from '../model/shopping-cart.model';

@Component({
  selector: 'app-available-tours',
  templateUrl: './available-tours.component.html',
  styleUrls: ['./available-tours.component.css']
})
export class AvailableToursComponent implements OnInit {

  tours: Tour[] = [];
  filteredTours: Tour[] = [];
  page: number = 1;
  pageSize: number = 10;
  shoppingCart: ShoppingCart | null = null;
  filterOnSaleOnly: boolean = false;
  sortByDiscount: 'asc' | 'desc' | 'none' = 'none';

  constructor(
    private marketplaceService: MarketplaceService,
    private shoppingCartService: ShoppingCartService
  ) { }

  ngOnInit(): void {
    this.loadTours();
    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });
  }

  loadTours(): void {
    this.marketplaceService.getTours(this.page, this.pageSize).subscribe({
      next: (result: any) => {
        console.log('Raw response from /published endpoint:', result);
        // Backend might return Tour[] directly instead of PagedResults<Tour>
        this.tours = result.results || result || [];
        console.log('Tours loaded:', this.tours);
        // Backend already includes sale info in Tour objects
        if (this.tours && this.tours.length > 0) {
          this.tours.forEach(tour => {
            console.log(`Tour ${tour.id} (${tour.name}): price=${tour.price}, discountPercent=${tour.discountPercent}, isOnSale=${this.isOnSale(tour)}`);
            if (tour.discountPercent && tour.discountPercent > 0) {
              console.log(`  -> ON SALE: ${tour.discountPercent}% off`);
            }
            if (tour.isPurchased) {
              console.log(`  -> Already purchased by user`);
            }
          });
        }
        this.applyFilters();
      },
      error: (err: any) => {
        console.error('Error loading tours', err);
      }
    });
  }

  applyFilters(): void {
    this.filteredTours = [...this.tours];

    // Filter by sale status
    if (this.filterOnSaleOnly) {
      this.filteredTours = this.filteredTours.filter(tour => this.isOnSale(tour));
    }

    // Sort by discount
    if (this.sortByDiscount !== 'none') {
      this.filteredTours.sort((a, b) => {
        const discountA = a.discountPercent || 0;
        const discountB = b.discountPercent || 0;
        return this.sortByDiscount === 'asc' ? discountA - discountB : discountB - discountA;
      });
    }
  }

  getTourDiscount(tour: Tour): number {
    return tour.discountPercent || 0;
  }

  getDiscountedPrice(tour: Tour): number {
    if (!tour.price) return 0;
    const discount = tour.discountPercent || 0;
    if (discount > 0) {
      const discountedPrice = tour.price - (tour.price * discount / 100);
      console.log(`Tour ${tour.id} (${tour.name}): original=${tour.price}, discount=${discount}%, final=${discountedPrice}`);
      return discountedPrice;
    }
    return tour.price;
  }

  getOriginalPrice(tour: Tour): number {
    // Backend returns original price in tour.price field
    return tour.price || 0;
  }

  isOnSale(tour: Tour): boolean {
    const discount = tour.discountPercent || 0;
    return discount > 0;
  }

  addToCart(tour: Tour): void {
    if (tour.id) {
      if (this.shoppingCart && this.shoppingCart.items.some(item => item.tourId === tour.id)) {
        alert('Tura je već u korpi!');
        return;
      }

      this.shoppingCartService.addToCart(tour.id).subscribe({
        next: () => {
          alert('Tura dodata u korpu!');
        },
        error: (err: any) => {
          const errorMessage = err.error && typeof err.error === 'string' ? err.error : 'Greška pri dodavanju.';
          if (errorMessage.includes('Tour is already in the cart.')) {
            alert('Tura je već u korpi!');
          } else {
            alert(`Greška: ${errorMessage}`);
          }
        }
      });
    }
  }

  isTourConfirmed(tour: Tour): boolean {
    return tour.status === TourStatus.Confirmed;
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onSortChange(direction: 'asc' | 'desc' | 'none'): void {
    this.sortByDiscount = direction;
    this.applyFilters();
  }
}
