import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CouponService } from 'src/app/feature-modules/marketplace/coupon.service';
import { TourAuthoringService } from 'src/app/feature-modules/tour-authoring/tour-authoring.service';
import { Coupon, CreateCouponDto } from 'src/app/feature-modules/marketplace/model/coupon.model';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-coupon-form',
  templateUrl: './coupon-form.component.html',
  styleUrls: ['./coupon-form.component.css']
})
export class CouponFormComponent implements OnInit {
  form: FormGroup;
  loading = true;
  submitting = false;
  coupon: Coupon | null = null;
  couponId: number | null = null;
  isEditMode = false;
  authorId: number = 0;
  tours: Tour[] = [];
  couponType: 'all' | 'specific' = 'all';

  constructor(
    private fb: FormBuilder,
    private couponService: CouponService,
    private tourAuthoringService: TourAuthoringService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
    this.form = this.fb.group({
      discountPercent: ['', [Validators.required, Validators.min(1), Validators.max(100)]],
      tourId: [null],
      validUntil: [null]
    });
  }

  ngOnInit(): void {
    this.loadTours();
    this.couponId = this.route.snapshot.paramMap.get('id') ? Number(this.route.snapshot.paramMap.get('id')) : null;
    
    if (this.couponId) {
      this.isEditMode = true;
      this.loadCoupon();
    } else {
      this.loading = false;
    }
  }

  loadTours(): void {
    this.tourAuthoringService.getTours().subscribe({
      next: (data) => {
        this.tours = data || [];
      },
      error: (error) => {
        console.error('Error loading tours:', error);
      }
    });
  }

  loadCoupon(): void {
    if (!this.couponId) return;
    
    this.couponService.getCoupon(this.couponId).subscribe({
      next: (data) => {
        this.coupon = data;
        this.couponType = data.tourId ? 'specific' : 'all';
        this.form.patchValue({
          discountPercent: data.discountPercent,
          tourId: data.tourId || null,
          validUntil: data.validUntil ? new Date(data.validUntil) : null
        });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading coupon:', error);
        this.loading = false;
      }
    });
  }

  onCouponTypeChange(): void {
    if (this.couponType === 'all') {
      this.form.patchValue({ tourId: null });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    const formData = this.form.value;
    
    // Filter out null tourId if 'all' type
    if (this.couponType === 'all') {
      formData.tourId = null;
    }

    const dto: CreateCouponDto = {
      discountPercent: formData.discountPercent,
      tourId: formData.tourId || undefined,
      bundleId: undefined,
      validUntil: formData.validUntil || undefined
    };

    if (this.isEditMode && this.couponId) {
      this.couponService.updateCoupon(this.couponId, dto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/coupons']);
        },
        error: (error) => {
          console.error('Error updating coupon:', error);
          this.submitting = false;
        }
      });
    } else {
      this.couponService.createCoupon(this.authorId, dto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/coupons']);
        },
        error: (error) => {
          console.error('Error creating coupon:', error);
          this.submitting = false;
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/tour-authoring/coupons']);
  }

  generateRandomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}
