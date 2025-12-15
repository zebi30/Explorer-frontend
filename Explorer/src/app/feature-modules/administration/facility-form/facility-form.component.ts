import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Facility, FacilityType} from '../model/facility.model';
import { FacilityService } from '../facility.service';
import { PublicEntityRequestService } from '../../tour-authoring/public-entity-request.service';
import { EntityType } from '../../tour-authoring/model/public-entity-request.model';

@Component({
  selector: 'xp-facility-form',
  templateUrl: './facility-form.component.html',
  styleUrls: ['./facility-form.component.css']
})
export class FacilityFormComponent implements OnChanges{
  @Output() facilityUpdated = new EventEmitter<null>();
  @Output() cancel = new EventEmitter<void>();
  @Input() facility: Facility;
  @Input() shouldEdit: boolean = false;

  constructor(
    private service: FacilityService,
    private publicEntityRequestService: PublicEntityRequestService
  ) {}
  ngOnChanges(): void {
      this.facilityForm.reset();
      if(this.shouldEdit) {
        this.facilityForm.patchValue(this.facility);
      }
  }

  facilityForm = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.maxLength(30)]),
    comment: new FormControl('', []),
    longitude: new FormControl(0, [Validators.required, Validators.min(-180), Validators.max(180)]),
    latitude: new FormControl(0, [Validators.required, Validators.min(-90), Validators.max(90)]),
    type: new FormControl(FacilityType.Other, [Validators.required]),
    makePublic: new FormControl(false),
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
        if (this.facilityForm.value.makePublic && result.id) {
          this.createPublicRequest(result.id);
        }
        this.facilityUpdated.emit();
      }
    });
  }

  createPublicRequest(facilityId: number): void {
    this.publicEntityRequestService.createRequest({
      entityType: EntityType.Facility,
      entityId: facilityId
    }).subscribe({
      next: () => {
        alert('Public entity request submitted successfully! It will be reviewed by an administrator.');
      },
      error: (err) => {
        if (err.status === 400) {
          alert('A public entity request for this facility already exists.');
        } else {
          alert('Failed to create public entity request. Please try again.');
        }
      }
    });
  }

  updateFacility(): void {
    if (this.facilityForm.invalid) { return; }
    const facility: Facility = {
      name: this.facilityForm.value.name || "",
      comment: this.facilityForm.value.comment || "",
      longitude: Number(this.facilityForm.value.longitude) || (this.facility?.longitude || 0),
      latitude: Number(this.facilityForm.value.latitude) || (this.facility?.latitude || 0),
      type: Number(this.facilityForm.value.type) as FacilityType || (this.facility?.type ?? FacilityType.Other),
      id: this.facility?.id,
    };
    this.service.updateFacility(facility).subscribe({
      next: () => { this.facilityUpdated.emit(); }
    });
  }

  onCancel(): void {
    this.facilityForm.reset();
    this.cancel.emit();
  }
  

    


}
