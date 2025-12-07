import { Component, Input, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { KeyPoint } from '../model/key-point.model';
import { TourAuthoringService } from '../../tour-authoring.service';
import { ActivatedRoute } from '@angular/router';
import { MapComponent } from 'src/app/shared/map/map.component'; 

@Component({
  selector: 'xp-tour-key-points',
  templateUrl: './tour-key-points.component.html',
  styleUrls: ['./tour-key-points.component.css']
})
export class TourKeyPointsComponent implements OnInit, AfterViewInit {
  @Input() tourId!: number; 
  keyPoints: KeyPoint[] = [];
  tourDistance: number = 0;

  @ViewChild(MapComponent) mapComponent!: MapComponent;

  keyPointForm = new FormGroup({
    name: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    imagePath: new FormControl('', [Validators.required]),
    secret: new FormControl('', [Validators.required]),
    latitude: new FormControl(0, [Validators.required]),
    longitude: new FormControl(0, [Validators.required]),
  });

  isFormVisible: boolean = false;

  constructor(private service: TourAuthoringService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.loadKeyPoints();
  }
  ngAfterViewInit(): void {
    if (this.keyPoints.length > 0 && this.mapComponent) {
      this.mapComponent.setWaypoints(this.keyPoints);
    }
  }

  loadKeyPoints(): void {
    this.service.getTour(this.tourId).subscribe(tour => {
      this.keyPoints = tour.keyPoints || [];
      this.tourDistance = tour.distanceInKm || 0;
      if(this.mapComponent && this.keyPoints.length > 0) {
        this.mapComponent.setWaypoints(this.keyPoints);
      }
    });
  }

  onMapClick(event: { lat: number; lng: number }): void {
    this.isFormVisible = true;
    this.keyPointForm.patchValue({
      latitude: event.lat,
      longitude: event.lng
    });
  }

  addKeyPoint(): void {
    if (this.keyPointForm.invalid) return;

    const kp: KeyPoint = {
      name: this.keyPointForm.value.name || '',
      description: this.keyPointForm.value.description || '',
      imagePath: this.keyPointForm.value.imagePath || '',
      secret: this.keyPointForm.value.secret || '',
      latitude: this.keyPointForm.value.latitude || 0,
      longitude: this.keyPointForm.value.longitude || 0,
    };

    this.service.addKeyPoint(this.tourId, kp).subscribe({
      next: (updatedTour) => {
        this.keyPoints = updatedTour.keyPoints || [];
        this.tourDistance = updatedTour.distanceInKm || 0;
        this.keyPointForm.reset();
        this.isFormVisible = false;
 
         if (this.mapComponent) {
            this.mapComponent.setWaypoints(this.keyPoints);
        }
      },
      error: (err) => console.error(err)
    });
  }
  onDistanceChanged(distance: number): void {

  if (Math.abs(this.tourDistance - distance) < 0.01) return;

  this.tourDistance = distance;
  
  this.service.updateTourDistance(this.tourId, distance).subscribe({
    next: () => { console.log('Distance updated successfully'); },
    error: (err) => { console.error('Failed to update distance', err); }
  });
}
}