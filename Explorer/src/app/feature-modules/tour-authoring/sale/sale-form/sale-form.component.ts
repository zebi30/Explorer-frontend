import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SaleService } from 'src/app/feature-modules/marketplace/sale.service';
import { TourAuthoringService } from 'src/app/feature-modules/tour-authoring/tour-authoring.service';
import { Sale, CreateSaleDto } from 'src/app/feature-modules/marketplace/model/sale.model';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-sale-form',
  templateUrl: './sale-form.component.html',
  styleUrls: ['./sale-form.component.css']
})
export class SaleFormComponent implements OnInit {
  form: FormGroup;
  loading = true;
  submitting = false;
  sale: Sale | null = null;
  saleId: number | null = null;
  isEditMode = false;
  authorId: number = 0;
  tours: Tour[] = [];
  selectedTours: number[] = [];

  constructor(
    private fb: FormBuilder,
    private saleService: SaleService,
    private tourAuthoringService: TourAuthoringService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
    this.form = this.fb.group({
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      discountPercent: ['', [Validators.required, Validators.min(1), Validators.max(100)]],
      tourIds: [[], [Validators.required, Validators.minLength(1)]]
    }, { validators: this.dateRangeValidator });
  }

  ngOnInit(): void {
    this.loadTours();
    this.saleId = this.route.snapshot.paramMap.get('id') ? Number(this.route.snapshot.paramMap.get('id')) : null;
    
    if (this.saleId) {
      this.isEditMode = true;
      this.loadSale();
    } else {
      this.loading = false;
    }
  }

  loadTours(): void {
    this.tourAuthoringService.getTours().subscribe({
      next: (data) => {
        this.tours = data;
        console.log('Loaded author tours:', this.tours);
      },
      error: (error) => {
        console.error('Error loading tours:', error);
        this.tours = [];
      }
    });
  }

  loadSale(): void {
    if (!this.saleId) return;
    
    this.saleService.getSale(this.saleId).subscribe({
      next: (data) => {
        this.sale = data;
        this.selectedTours = data.tourIds;
        
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);
        
        this.form.patchValue({
          startDate: startDate,
          endDate: endDate,
          discountPercent: data.discountPercent,
          tourIds: data.tourIds
        });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading sale:', error);
        this.loading = false;
      }
    });
  }

  dateRangeValidator(group: FormGroup): { [key: string]: boolean } | null {
    const start = group.get('startDate')?.value;
    const end = group.get('endDate')?.value;
    
    if (!start || !end) return null;
    
    const startDate = new Date(start);
    const endDate = new Date(end);
    const duration = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (startDate >= endDate) {
      return { 'invalidDateRange': true };
    }
    
    if (duration > 14) {
      return { 'salesDurationExceeded': true };
    }
    
    return null;
  }

  onTourSelectionChange(tourId: number, isSelected: boolean): void {
    if (isSelected) {
      if (!this.selectedTours.includes(tourId)) {
        this.selectedTours.push(tourId);
      }
    } else {
      this.selectedTours = this.selectedTours.filter(id => id !== tourId);
    }
    this.form.patchValue({ tourIds: this.selectedTours });
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }

    this.submitting = true;
    const formData = this.form.value;
    
    const dto: CreateSaleDto = {
      tourIds: formData.tourIds,
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      discountPercent: formData.discountPercent
    };

    if (this.isEditMode && this.saleId) {
      this.saleService.updateSale(this.saleId, dto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/sales']);
        },
        error: (error) => {
          console.error('Error updating sale:', error);
          this.submitting = false;
        }
      });
    } else {
      this.saleService.createSale(this.authorId, dto).subscribe({
        next: () => {
          this.submitting = false;
          this.router.navigate(['/tour-authoring/sales']);
        },
        error: (error) => {
          console.error('Error creating sale:', error);
          this.submitting = false;
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/tour-authoring/sales']);
  }

  isTourSelected(tourId: number): boolean {
    return this.selectedTours.includes(tourId);
  }

  getDaysRemaining(): number {
    const start = this.form.get('startDate')?.value;
    const end = this.form.get('endDate')?.value;
    
    if (!start || !end) return 0;
    
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  }
}
