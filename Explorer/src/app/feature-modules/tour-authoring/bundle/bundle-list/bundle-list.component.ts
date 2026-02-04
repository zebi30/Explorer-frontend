import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BundleService } from 'src/app/feature-modules/marketplace/bundle.service';
import { Bundle, BundleStatus } from 'src/app/feature-modules/marketplace/model/bundle.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'app-bundle-list',
  templateUrl: './bundle-list.component.html',
  styleUrls: ['./bundle-list.component.css']
})
export class BundleListComponent implements OnInit {
  bundles: Bundle[] = [];
  loading = true;
  authorId: number = 0;
  BundleStatus = BundleStatus;

  constructor(
    private bundleService: BundleService,
    private authService: AuthService,
    private router: Router
  ) {
    this.authorId = this.authService.user$.value.id;
  }

  ngOnInit(): void {
    this.loadBundles();
  }

  loadBundles(): void {
    this.loading = true;
    this.bundleService.getByAuthor(this.authorId).subscribe({
      next: (data) => {
        this.bundles = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bundles:', error);
        // Backend API not ready yet - show empty state
        this.bundles = [];
        this.loading = false;
      }
    });
  }

  createBundle(): void {
    this.router.navigate(['/tour-authoring/bundles/new']);
  }

  editBundle(bundle: Bundle): void {
    this.router.navigate(['/tour-authoring/bundles', bundle.id, 'edit']);
  }

  deleteBundle(bundleId: number): void {
    if (confirm('Are you sure you want to delete this bundle?')) {
      this.bundleService.deleteBundle(bundleId).subscribe({
        next: () => {
          this.bundles = this.bundles.filter(b => b.id !== bundleId);
        },
        error: (error) => {
          console.error('Error deleting bundle:', error);
        }
      });
    }
  }

  publishBundle(bundle: Bundle): void {
    this.bundleService.publishBundle(bundle.id).subscribe({
      next: (updated) => {
        const index = this.bundles.findIndex(b => b.id === bundle.id);
        if (index !== -1) {
          this.bundles[index] = updated;
        }
      },
      error: (error) => {
        console.error('Error publishing bundle:', error);
      }
    });
  }

  archiveBundle(bundle: Bundle): void {
    this.bundleService.archiveBundle(bundle.id).subscribe({
      next: (updated) => {
        const index = this.bundles.findIndex(b => b.id === bundle.id);
        if (index !== -1) {
          this.bundles[index] = updated;
        }
      },
      error: (error) => {
        console.error('Error archiving bundle:', error);
      }
    });
  }

  getStatusLabel(status: BundleStatus): string {
    const labels: { [key in BundleStatus]: string } = {
      [BundleStatus.DRAFT]: 'Nacrt',
      [BundleStatus.PUBLISHED]: 'Objavljeno',
      [BundleStatus.ARCHIVED]: 'Arhivirano'
    };
    return labels[status];
  }

  canPublish(bundle: Bundle): boolean {
    return bundle.status === BundleStatus.DRAFT;
  }

  canArchive(bundle: Bundle): boolean {
    return bundle.status === BundleStatus.PUBLISHED;
  }

  canDelete(bundle: Bundle): boolean {
    return bundle.status === BundleStatus.DRAFT;
  }

  canEdit(bundle: Bundle): boolean {
    return bundle.status === BundleStatus.DRAFT || bundle.status === BundleStatus.PUBLISHED;
  }
}
