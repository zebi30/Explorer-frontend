import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CouponService } from 'src/app/feature-modules/marketplace/coupon.service';
import { Coupon } from 'src/app/feature-modules/marketplace/model/coupon.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-coupon-list',
  templateUrl: './coupon-list.component.html',
  styleUrls: ['./coupon-list.component.css']
})
export class CouponListComponent implements OnInit {
  coupons: Coupon[] = [];
  loading = true;
  authorId: number = 0;
  displayedColumns: string[] = ['code', 'discount', 'validUntil', 'tourId', 'createdAt', 'actions'];

  constructor(
    private couponService: CouponService,
    private authService: AuthService,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
  }

  ngOnInit(): void {
    this.loadCoupons();
  }

  loadCoupons(): void {
    this.loading = true;
    this.couponService.getByAuthor(this.authorId).subscribe({
      next: (data) => {
        this.coupons = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading coupons:', error);
        this.loading = false;
      }
    });
  }

  createCoupon(): void {
    this.router.navigate(['/tour-authoring/coupons/new']);
  }

  editCoupon(coupon: Coupon): void {
    this.router.navigate(['/tour-authoring/coupons', coupon.id, 'edit']);
  }

  deleteCoupon(couponId: number): void {
    if (confirm('Da li ste sigurni da želite obrisati ovaj kupon?')) {
      this.couponService.deleteCoupon(couponId).subscribe({
        next: () => {
          this.coupons = this.coupons.filter(c => c.id !== couponId);
        },
        error: (error) => {
          console.error('Error deleting coupon:', error);
        }
      });
    }
  }

  isExpired(coupon: Coupon): boolean {
    if (!coupon.validUntil) return false;
    return new Date(coupon.validUntil) < new Date();
  }

  getValidUntilLabel(coupon: Coupon): string {
    if (!coupon.validUntil) return 'Bez isteka';
    const date = new Date(coupon.validUntil);
    return date.toLocaleDateString('sr-RS');
  }

  copyToClipboard(code: string): void {
    navigator.clipboard.writeText(code).then(() => {
      alert('Kod kupona kopiran!');
    });
  }
}
