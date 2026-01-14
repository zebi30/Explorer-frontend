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
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bundles:', error);
        this.loading = false;
      }
    });
  }

  purchaseBundle(bundle: Bundle): void {
    if (confirm(`Da li želite da kupite paket "${bundle.name}" za ${bundle.price} AC?`)) {
      this.purchasing = true;
      this.shoppingCartService.purchaseBundle(bundle.id).subscribe({
        next: (result) => {
          this.purchasing = false;
          alert('Paket je uspešno kupljen! Ture su dodate u vašu kolekciju.');
          this.router.navigate(['/marketplace/my-tours']);
        },
        error: (error) => {
          console.error('Error purchasing bundle:', error);
          this.purchasing = false;
          alert('Greška pri kupovanju paketa. Proverite da li imate dovoljno AC.');
        }
      });
    }
  }
}
