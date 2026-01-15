import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BundleService } from 'src/app/feature-modules/marketplace/bundle.service';
import { ShoppingCartService } from 'src/app/feature-modules/marketplace/shopping-cart.service';
import { Bundle, BundleStatus } from 'src/app/feature-modules/marketplace/model/bundle.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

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

  constructor(
    private bundleService: BundleService,
    private shoppingCartService: ShoppingCartService,
    private authService: AuthService,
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
    if (confirm(`Do you want to purchase bundle "${bundle.name}" for ${bundle.price} AC?`)) {
      this.purchasing = true;
      this.shoppingCartService.purchaseBundle(bundle.id).subscribe({
        next: (result) => {
          this.purchasing = false;
          alert('Bundle successfully purchased! Tours have been added to your collection.');
          this.router.navigate(['/marketplace/my-tours']);
        },
        error: (error) => {
          console.error('Error purchasing bundle:', error);
          this.purchasing = false;
          alert('Error purchasing bundle. Check if you have enough AC.');
        }
      });
    }
  }
}
