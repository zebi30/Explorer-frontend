import { Component, OnInit } from '@angular/core';
import { FacilityService } from '../facility.service';
import { Facility, FacilityType } from '../model/facility.model';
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
  constructor(private service: FacilityService) { }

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

  onAddClicked(): void {
    this.shouldEdit = false;
    this.shouldRenderFacilityForm = true;
  }

}
