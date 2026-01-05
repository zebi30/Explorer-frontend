import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PublicEntityRequestService } from '../../tour-authoring/public-entity-request.service';
import { TourAuthoringService } from '../../tour-authoring/tour-authoring.service';
import { AdministrationService } from '../administration.service';
import { PublicEntityRequest, EntityType } from '../../tour-authoring/model/public-entity-request.model';
import { KeyPoint } from '../../tour-authoring/authoring/model/key-point.model';
import { Facility } from '../model/facility.model';
import { RejectDialogComponent } from './reject-dialog/reject-dialog.component';

@Component({
  selector: 'xp-admin-request-details',
  templateUrl: './admin-request-details.component.html',
  styleUrls: ['./admin-request-details.component.css']
})
export class AdminRequestDetailsComponent implements OnInit {
  request: PublicEntityRequest | null = null;
  keyPoint: KeyPoint | null = null;
  facility: Facility | null = null;
  isLoading: boolean = false;
  isProcessing: boolean = false;

  EntityType = EntityType;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private requestService: PublicEntityRequestService,
    private tourAuthoringService: TourAuthoringService,
    private administrationService: AdministrationService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadRequestDetails(Number(id));
    }
  }

  loadRequestDetails(id: number): void {
    this.isLoading = true;
    this.requestService.getRequestById(id).subscribe({
      next: (request) => {
        this.request = request;
        this.loadEntityDetails();
      },
      error: (error) => {
        console.error('Error loading request:', error);
        this.snackBar.open('Error loading request details', 'Close', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  loadEntityDetails(): void {
    if (!this.request) return;

    // KeyPoint and Facility details are not loaded separately
    // Admin only needs to see the request information
    // The actual entity details can be added later if backend provides endpoints
    this.isLoading = false;
  }

  approveRequest(): void {
    if (!this.request?.id) return;

    this.isProcessing = true;
    this.requestService.approveRequest(this.request.id).subscribe({
      next: () => {
        this.snackBar.open('Request approved successfully!', 'Close', { duration: 3000 });
        this.router.navigate(['/admin/requests']);
      },
      error: (error) => {
        console.error('Error approving request:', error);
        this.snackBar.open('Error approving request', 'Close', { duration: 3000 });
        this.isProcessing = false;
      }
    });
  }

  rejectRequest(): void {
    if (!this.request?.id) return;

    const dialogRef = this.dialog.open(RejectDialogComponent, {
      width: '500px',
      data: { requestId: this.request.id }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.comment) {
        this.isProcessing = true;
        this.requestService.rejectRequest(this.request!.id!, result.comment).subscribe({
          next: () => {
            this.snackBar.open('Request rejected', 'Close', { duration: 3000 });
            this.router.navigate(['/admin/requests']);
          },
          error: (error) => {
            console.error('Error rejecting request:', error);
            this.snackBar.open('Error rejecting request', 'Close', { duration: 3000 });
            this.isProcessing = false;
          }
        });
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/requests']);
  }

  getEntityTypeName(type: EntityType): string {
    return type === EntityType.KeyPoint ? 'Key Point' : 'Facility';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('sr-RS', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
