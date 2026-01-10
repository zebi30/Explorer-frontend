import { Component, OnInit } from '@angular/core';
import { AuthorFacilityService } from '../author-facility.service';
import { Facility, FacilityType } from '../../administration/model/facility.model';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'xp-author-facility',
  templateUrl: './author-facility.component.html',
  styleUrls: ['./author-facility.component.css']
})
export class AuthorFacilityComponent implements OnInit {

  facilities: Facility[] = [];
  selectedFacility: Facility | undefined;
  public FacilityType = FacilityType;
  shouldRenderFacilityForm: boolean = false;
  shouldEdit: boolean = false;

  constructor(
    private service: AuthorFacilityService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.getFacilities();
  }

  getFacilities(): void {
    this.service.getFacilities().subscribe({
      next: (result: Facility[]) => {
        this.facilities = result;
      },
      error: (err) => {
        this.snackBar.open('Failed to load facilities', 'Close', { duration: 3000 });
      }
    });
  }

  deleteFacility(id: number): void {
    if (confirm('Are you sure you want to delete this facility?')) {
      this.service.deleteFacility(id).subscribe({
        next: () => {
          this.snackBar.open('Facility deleted successfully', 'Close', { duration: 3000 });
          this.getFacilities();
        },
        error: (err) => {
          this.snackBar.open('Failed to delete facility', 'Close', { duration: 3000 });
        }
      });
    }
  }

  onEditClicked(facility: Facility): void {
    this.selectedFacility = facility;
    this.shouldRenderFacilityForm = true;
    this.shouldEdit = true;
  }

  onAddClicked(): void {
    this.selectedFacility = undefined;
    this.shouldEdit = false;
    this.shouldRenderFacilityForm = true;
  }

  onFacilityUpdated(): void {
    this.shouldRenderFacilityForm = false;
    this.getFacilities();
  }

  onFormCancel(): void {
    this.shouldRenderFacilityForm = false;
  }
}
