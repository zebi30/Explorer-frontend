import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { BundleService } from 'src/app/feature-modules/marketplace/bundle.service';
import { TourAuthoringService } from 'src/app/feature-modules/tour-authoring/tour-authoring.service';
import { Bundle, CreateBundleDto, UpdateBundleDto } from 'src/app/feature-modules/marketplace/model/bundle.model';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-bundle-form',
  templateUrl: './bundle-form.component.html',
  styleUrls: ['./bundle-form.component.css']
})
export class BundleFormComponent implements OnInit {
  form: FormGroup;
  loading = true;
  submitting = false;
  bundle: Bundle | null = null;
  bundleId: number | null = null;
  isEditMode = false;
  authorId: number = 0;
  tours: Tour[] = [];
  selectedTours: number[] = [];
  totalToursPrice: number = 0;

  constructor(
    private fb: FormBuilder,
    private bundleService: BundleService,
    private tourAuthoringService: TourAuthoringService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      price: ['', [Validators.required, Validators.min(0)]],
      tourIds: [[], [this.minLengthArray(1)]]
    });
  }

  ngOnInit(): void {
    this.loadTours();
    this.bundleId = this.route.snapshot.paramMap.get('id') ? Number(this.route.snapshot.paramMap.get('id')) : null;
    
    if (this.bundleId) {
      this.isEditMode = true;
      this.loadBundle();
    } else {
      this.loading = false;
    }
  }

  loadTours(): void {
    // Load author's tours
    this.tourAuthoringService.getTours().subscribe({
      next: (data) => {
        this.tours = data || [];
        console.log('Loaded tours:', this.tours);
        // Recalculate total price after tours are loaded (for edit mode)
        if (this.isEditMode && this.selectedTours.length > 0) {
          this.calculateTotalPrice();
        }
      },
      error: (error) => {
        console.error('Error loading tours:', error);
      }
    });
  }

  loadBundle(): void {
    if (!this.bundleId) return;
    
    this.bundleService.getBundleForAuthor(this.bundleId).subscribe({
      next: (data) => {
        this.bundle = data;
        this.selectedTours = data.tourIds;
        this.form.patchValue({
          name: data.name,
          price: data.price,
          tourIds: data.tourIds
        });
        // Price will be calculated after tours are loaded (in loadTours callback)
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bundle:', error);
        this.loading = false;
      }
    });
  }

  onTourSelectionChange(tourId: number, event: MatCheckboxChange): void {
    const isSelected = event.checked;
    if (isSelected) {
      if (!this.selectedTours.includes(tourId)) {
        this.selectedTours.push(tourId);
      }
    } else {
      this.selectedTours = this.selectedTours.filter(id => id !== tourId);
    }
    this.form.patchValue({ tourIds: this.selectedTours });
    this.calculateTotalPrice();
  }

  calculateTotalPrice(): void {
    if (this.selectedTours.length === 0) {
      this.totalToursPrice = 0;
      return;
    }
    
    // Calculate total price from selected tours locally
    this.totalToursPrice = this.selectedTours.reduce((total, tourId) => {
      const tour = this.tours.find(t => t.id === tourId);
      return total + (tour?.price || 0);
    }, 0);
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    const formData = this.form.value;

    if (this.isEditMode && this.bundleId) {
      this.bundleService.updateBundle(this.bundleId, formData as UpdateBundleDto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/bundles']);
        },
        error: (error) => {
          console.error('Error updating bundle:', error);
          this.submitting = false;
        }
      });
    } else {
      this.bundleService.createBundle(this.authorId, formData as CreateBundleDto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/bundles']);
        },
        error: (error) => {
          console.error('Error creating bundle:', error);
          this.submitting = false;
        }
      });
    }
  }

  minLengthArray(min: number) {
    return (control: any) => {
      if (!control.value || !Array.isArray(control.value)) {
        return { required: true };
      }
      return control.value.length >= min ? null : { minLength: true };
    };
  }

  cancel(): void {
    this.router.navigate(['/tour-authoring/bundles']);
  }

  isTourSelected(tourId: number): boolean {
    return this.selectedTours.includes(tourId);
  }
}
