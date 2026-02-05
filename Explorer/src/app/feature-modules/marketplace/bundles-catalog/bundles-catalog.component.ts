import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BundleService } from 'src/app/feature-modules/marketplace/bundle.service';
import { ShoppingCartService } from 'src/app/feature-modules/marketplace/shopping-cart.service';
import { Bundle, BundleStatus } from 'src/app/feature-modules/marketplace/model/bundle.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { WalletService } from '../wallet.service';

@Component({
  selector: 'app-bundles-catalog',
  templateUrl: './bundles-catalog.component.html',
  styleUrls: ['./bundles-catalog.component.css']
})
export class BundlesCatalogComponent implements OnInit {
  bundles: Bundle[] = [];
  loading = true;
  purchasing = false;
  touristId: number = 0;
  latestBalance: number | null = null;

  constructor(
    private bundleService: BundleService,
    private shoppingCartService: ShoppingCartService,
    private authService: AuthService,
    private walletService: WalletService,
    private router: Router
  ) {
    this.touristId = this.authService.user$.value.id;
  }

  ngOnInit(): void {
    this.loadBundles();
  }

  loadBundles(): void {
    this.loading = true;
    this.bundleService.getPublished().subscribe({
      next: (data) => {
        this.bundles = data.filter(b => b.status === BundleStatus.PUBLISHED);
        console.log('Loaded published bundles:', this.bundles);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bundles:', error);
        console.error('Error details:', error.error);
        // Show empty state if backend not ready
        this.bundles = [];
        this.loading = false;
      }
    });
  }

  purchaseBundle(bundle: Bundle): void {
    if (!bundle) {
      alert('Bundle not found.');
      return;
    }

    this.purchasing = true;
    this.shoppingCartService.addBundleToCart(bundle.id).subscribe({
      next: (cart) => {
        this.purchasing = false;
        alert('Bundle added to your cart. Complete checkout to purchase.');
        this.router.navigate(['/shopping-cart']);
      },
      error: (error) => {
        console.error('Error adding bundle to cart:', error);
        this.purchasing = false;
        const message = error?.error?.message || 'Error adding bundle to cart. Please try again.';
        alert(message);
      }
    });
  }
}
