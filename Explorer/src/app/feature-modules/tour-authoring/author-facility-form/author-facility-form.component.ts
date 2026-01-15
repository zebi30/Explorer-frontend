import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Facility, FacilityType } from '../../administration/model/facility.model';
import { AuthorFacilityService } from '../author-facility.service';
import { PublicEntityRequestService } from '../public-entity-request.service';
import { EntityType } from '../model/public-entity-request.model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'xp-author-facility-form',
  templateUrl: './author-facility-form.component.html',
  styleUrls: ['./author-facility-form.component.css']
})
export class AuthorFacilityFormComponent implements OnChanges {
  @Output() facilityUpdated = new EventEmitter<null>();
  @Output() cancel = new EventEmitter<void>();
  @Input() facility: Facility | undefined;
  @Input() shouldEdit: boolean = false;

  constructor(
    private service: AuthorFacilityService,
    private publicEntityRequestService: PublicEntityRequestService,
    private snackBar: MatSnackBar
  ) {}

  ngOnChanges(): void {
    this.facilityForm.reset();
    if (this.shouldEdit && this.facility) {
      this.facilityForm.patchValue(this.facility);
    }
  }

  facilityForm = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.maxLength(30)]),
    comment: new FormControl('', []),
    longitude: new FormControl(0, [Validators.required, Validators.min(-180), Validators.max(180)]),
    latitude: new FormControl(0, [Validators.required, Validators.min(-90), Validators.max(90)]),
    type: new FormControl(FacilityType.Other, [Validators.required]),
    makePublic: new FormControl(true),
  });

  addFacility(): void {
    if (this.facilityForm.invalid) { return; }
    
    const facility: Facility = {
      name: this.facilityForm.value.name || "",
      comment: this.facilityForm.value.comment || "",
      longitude: Number(this.facilityForm.value.longitude) || 0,
      latitude: Number(this.facilityForm.value.latitude) || 0,
      type: Number(this.facilityForm.value.type) as FacilityType || FacilityType.Other,
    };

    this.service.addFacility(facility).subscribe({
      next: (result) => {
        this.snackBar.open('Facility created successfully', 'Close', { duration: 3000 });
        
        if (this.facilityForm.value.makePublic && result.id) {
          this.createPublicRequest(result.id);
        }
        this.facilityUpdated.emit();
      },
      error: (err) => {
        this.snackBar.open('Failed to create facility', 'Close', { duration: 3000 });
      }
    });
  }

  createPublicRequest(facilityId: number): void {
    this.publicEntityRequestService.createRequest({
      entityType: EntityType.Facility,
      entityId: facilityId
    }).subscribe({
      next: () => {
        this.snackBar.open('Public entity request submitted successfully! It will be reviewed by an administrator.', 'Close', { duration: 5000 });
      },
      error: (err) => {
        if (err.status === 400) {
          this.snackBar.open('A public entity request for this facility already exists.', 'Close', { duration: 3000 });
        } else {
          this.snackBar.open('Failed to create public entity request. Please try again.', 'Close', { duration: 3000 });
        }
      }
    });
  }

  updateFacility(): void {
    if (this.facilityForm.invalid || !this.facility) { return; }
    
    const facility: Facility = {
      name: this.facilityForm.value.name || "",
      comment: this.facilityForm.value.comment || "",
      longitude: Number(this.facilityForm.value.longitude) || this.facility.longitude,
      latitude: Number(this.facilityForm.value.latitude) || this.facility.latitude,
      type: Number(this.facilityForm.value.type) as FacilityType || this.facility.type,
      id: this.facility.id,
    };

    this.service.updateFacility(facility).subscribe({
      next: () => {
        this.snackBar.open('Facility updated successfully', 'Close', { duration: 3000 });
        this.facilityUpdated.emit();
      },
      error: (err) => {
        this.snackBar.open('Failed to update facility', 'Close', { duration: 3000 });
      }
    });
  }

  onCancel(): void {
    this.facilityForm.reset();
    this.cancel.emit();
  }
}
