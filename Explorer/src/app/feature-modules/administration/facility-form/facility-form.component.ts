import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Facility, FacilityType} from '../model/facility.model';
import { FacilityService } from '../facility.service';

@Component({
  selector: 'xp-facility-form',
  templateUrl: './facility-form.component.html',
  styleUrls: ['./facility-form.component.css']
})
export class FacilityFormComponent implements OnChanges{
  @Output() facilityUpdated = new EventEmitter<null>();
  @Input() facility: Facility;
  @Input() shouldEdit: boolean = false;

  constructor(private service: FacilityService) {}
  ngOnChanges(): void {
      this.facilityForm.reset();
      if(this.shouldEdit) {
        this.facilityForm.patchValue(this.facility);
      }
  }

  facilityForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    comment: new FormControl('', [Validators.required]),
    longitude: new FormControl(Number(0), [Validators.required]),
    latitude: new FormControl(Number(0), [Validators.required]),
    type: new FormControl(FacilityType.Other, [Validators.required]),
  });

 addFacility(): void {
    const facility: Facility = {
      name: this.facilityForm.value.name || "",
      comment: this.facilityForm.value.comment || "",
      longitude: Number(this.facilityForm.value.longitude) || 0,
      latitude: Number(this.facilityForm.value.latitude) || 0,
      type: Number(this.facilityForm.value.type) as FacilityType || FacilityType.Other,
    };
    this.service.addFacility(facility).subscribe({
      next: () => { this.facilityUpdated.emit() }
    });
  }

  updateFacility(): void {
    const facility: Facility = {
      name: this.facilityForm.value.name || "",
      comment: this.facilityForm.value.comment || "",
      longitude: Number(this.facilityForm.value.longitude) || 0,
      latitude: Number(this.facilityForm.value.latitude) || 0,
      type: Number(this.facilityForm.value.type) as FacilityType || FacilityType.Other,
    };
    facility.id = this.facility.id;
    this.service.updateFacility(facility).subscribe({
      next: () => { this.facilityUpdated.emit();}
    });
  }
  

    


}
