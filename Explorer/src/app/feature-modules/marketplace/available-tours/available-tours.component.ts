import { Component, OnInit } from '@angular/core';
import { Tour, TourStatus } from '../../tour-authoring/authoring/model/tour.model';
import { MarketplaceService } from '../marketplace.service';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { ShoppingCartService } from '../shopping-cart.service';
import { SaleService } from '../sale.service';
import { Sale } from '../model/sale.model';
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
  activeSales: Sale[] = [];
  tourSaleDiscounts: { [tourId: number]: number } = {};
  filterOnSaleOnly: boolean = false;
  sortByDiscount: 'asc' | 'desc' | 'none' = 'none';

  constructor(
    private marketplaceService: MarketplaceService,
    private shoppingCartService: ShoppingCartService,
    private saleService: SaleService
  ) { }

  ngOnInit(): void {
    this.loadTours();
    this.loadActiveSales();
    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });
  }

  loadTours(): void {
    this.marketplaceService.getTours(this.page, this.pageSize).subscribe({
      next: (result: PagedResults<Tour>) => {
        this.tours = result.results;
        this.applyFilters();
      },
      error: (err: any) => {
        console.error('Error loading tours', err);
      }
    });
  }

  loadActiveSales(): void {
    this.saleService.getActiveSales().subscribe({
      next: (sales) => {
        this.activeSales = sales;
        // Build discount map
        sales.forEach(sale => {
          sale.tourIds.forEach(tourId => {
            this.tourSaleDiscounts[tourId] = Math.max(this.tourSaleDiscounts[tourId] || 0, sale.discountPercent);
          });
        });
        this.applyFilters();
      },
      error: (err) => {
        console.error('Error loading sales:', err);
      }
    });
  }

  applyFilters(): void {
    this.filteredTours = [...this.tours];

    // Filter by sale status
    if (this.filterOnSaleOnly) {
      this.filteredTours = this.filteredTours.filter(tour => tour.id && this.tourSaleDiscounts[tour.id] > 0);
    }

    // Sort by discount
    if (this.sortByDiscount !== 'none') {
      this.filteredTours.sort((a, b) => {
        const discountA = (a.id && this.tourSaleDiscounts[a.id]) || 0;
        const discountB = (b.id && this.tourSaleDiscounts[b.id]) || 0;
        return this.sortByDiscount === 'asc' ? discountA - discountB : discountB - discountA;
      });
    }
  }

  getTourDiscount(tour: Tour): number {
    return tour.id ? this.tourSaleDiscounts[tour.id] || 0 : 0;
  }

  getDiscountedPrice(tour: Tour): number {
    if (!tour.price) return 0;
    const discount = this.getTourDiscount(tour);
    return tour.price - (tour.price * discount / 100);
  }

  isOnSale(tour: Tour): boolean {
    return tour.id && this.tourSaleDiscounts[tour.id] > 0 || false;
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
