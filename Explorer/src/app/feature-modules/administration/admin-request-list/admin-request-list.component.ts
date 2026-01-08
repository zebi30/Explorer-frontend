import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { PublicEntityRequestService } from '../../tour-authoring/public-entity-request.service';
import { PublicEntityRequest, EntityType, RequestStatus } from '../../tour-authoring/model/public-entity-request.model';

@Component({
  selector: 'xp-admin-request-list',
  templateUrl: './admin-request-list.component.html',
  styleUrls: ['./admin-request-list.component.css']
})
export class AdminRequestListComponent implements OnInit {
  requests: PublicEntityRequest[] = [];
  filteredRequests: PublicEntityRequest[] = [];
  isLoading: boolean = false;
  
  // Filters
  filterType: string = 'all'; // 'all', 'keypoint', 'facility'
  sortBy: string = 'date'; // 'date', 'type'

  EntityType = EntityType;
  RequestStatus = RequestStatus;

  constructor(
    private requestService: PublicEntityRequestService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading = true;
    this.requestService.getPendingRequests().subscribe({
      next: (data) => {
        this.requests = data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading requests:', error);
        this.isLoading = false;
      }
    });
  }

  applyFilters(): void {
    let filtered = [...this.requests];

    // Filter by type
    if (this.filterType === 'keypoint') {
      filtered = filtered.filter(r => r.entityType === EntityType.KeyPoint);
    } else if (this.filterType === 'facility') {
      filtered = filtered.filter(r => r.entityType === EntityType.Facility);
    }

    // Sort
    if (this.sortBy === 'date') {
      filtered.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    } else if (this.sortBy === 'type') {
      filtered.sort((a, b) => a.entityType - b.entityType);
    }

    this.filteredRequests = filtered;
  }

  onFilterChange(): void {
    this.applyFilters();
  }

  onSortChange(): void {
    this.applyFilters();
  }

  getEntityTypeName(type: EntityType): string {
    return type === EntityType.KeyPoint ? 'Key Point' : 'Facility';
  }

  viewRequestDetails(request: PublicEntityRequest): void {
    this.router.navigate(['/admin/requests', request.id]);
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('sr-RS', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
