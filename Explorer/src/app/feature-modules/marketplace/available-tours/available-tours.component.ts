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
  page: number = 1;
  pageSize: number = 10;
  shoppingCart: ShoppingCart | null = null;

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
      next: (result: PagedResults<Tour>) => {
        this.tours = result.results;
      },
      error: (err: any) => {
        console.error('Error loading tours', err);
      }
    });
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

  isTourConfirmed(tour: Tour): boolean {
    return tour.status === TourStatus.Confirmed;
  }
}
