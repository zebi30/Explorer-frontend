import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SaleService } from 'src/app/feature-modules/marketplace/sale.service';
import { Sale } from 'src/app/feature-modules/marketplace/model/sale.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-sale-list',
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.css']
})
export class SaleListComponent implements OnInit {
  sales: Sale[] = [];
  loading = true;
  authorId: number = 0;
  displayedColumns: string[] = ['startDate', 'endDate', 'discount', 'tourCount', 'status', 'actions'];

  constructor(
    private saleService: SaleService,
    private authService: AuthService,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
  }

  ngOnInit(): void {
    this.loadSales();
  }

  loadSales(): void {
    this.loading = true;
    this.saleService.getMySales().subscribe({
      next: (data) => {
        this.sales = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading sales:', error);
        this.sales = [];
        this.loading = false;
      }
    });
  }

  createSale(): void {
    this.router.navigate(['/tour-authoring/sales/new']);
  }

  editSale(sale: Sale): void {
    this.router.navigate(['/tour-authoring/sales', sale.id, 'edit']);
  }

  deleteSale(saleId: number): void {
    if (confirm('Are you sure you want to delete this sale?')) {
      this.saleService.deleteSale(saleId).subscribe({
        next: () => {
          this.sales = this.sales.filter(s => s.id !== saleId);
        },
        error: (error) => {
          console.error('Error deleting sale:', error);
        }
      });
    }
  }

  isActive(sale: Sale): boolean {
    const now = new Date();
    const startDate = new Date(sale.startDate);
    const endDate = new Date(sale.endDate);
    return now >= startDate && now <= endDate;
  }

  isUpcoming(sale: Sale): boolean {
    const now = new Date();
    return new Date(sale.startDate) > now;
  }

  isExpired(sale: Sale): boolean {
    const now = new Date();
    return new Date(sale.endDate) < now;
  }

  getStatusLabel(sale: Sale): string {
    if (this.isActive(sale)) return 'Aktivna';
    if (this.isUpcoming(sale)) return 'Predstoji';
    return 'Završena';
  }

  getStatusColor(sale: Sale): string {
    if (this.isActive(sale)) return 'active';
    if (this.isUpcoming(sale)) return 'upcoming';
    return 'expired';
  }
}
