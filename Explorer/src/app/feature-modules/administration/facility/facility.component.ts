import { Component, OnInit } from '@angular/core';
import { FacilityService } from '../facility.service';
import { Facility, FacilityType } from '../model/facility.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { PagedResults } from 'src/app/shared/model/paged-results.model';


@Component({
  selector: 'xp-facility',
  templateUrl: './facility.component.html',
  styleUrls: ['./facility.component.css']
})

export class FacilityComponent implements OnInit {

  facility: Facility[] = [];
  selectedFacility: Facility;
  public FacilityType = FacilityType;
  shouldRenderFacilityForm: boolean = false;
  shouldEdit: boolean = false;
  constructor(private service: FacilityService, private dialog: MatDialog) { }

  ngOnInit(): void {
    this.getFacility();
  }

  getFacility(): void {
      this.service.getFacility().subscribe({
        next: (result: PagedResults<Facility>) => {
          this.facility = result.results;
        },
        error: () => {
        }
      })
    }

  deleteFacility(id: number): void {
    this.service.deleteFacility(id).subscribe({
      next: () => {
        this.getFacility();
      },
    })
  }

  onEditClicked(facility: Facility): void {
    this.selectedFacility = facility;
    this.shouldRenderFacilityForm = true;
    this.shouldEdit = true;
  }

  confirmDelete(facility: Facility): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      data: {
        title: 'Delete facility',
        message: `Are you sure you want to delete facility "${facility.name}"?`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.deleteFacility(facility.id || 0);
      }
    });
  }

  onAddClicked(): void {
    this.selectedFacility = undefined as any;
    this.shouldEdit = false;
    this.shouldRenderFacilityForm = true;
  }

  getFacilitiesByType(type: FacilityType): Facility[] {
    return this.facility.filter(f => f.type === type);
  }

  onFormCancel(): void {
    this.shouldRenderFacilityForm = false;
  }

}
