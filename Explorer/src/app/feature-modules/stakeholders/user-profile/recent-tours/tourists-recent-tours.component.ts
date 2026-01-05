import { Component, Input, OnInit } from '@angular/core';
import { PublishedTour } from 'src/app/feature-modules/tour-authoring/model/published-tours.model';

@Component({
  selector: 'xp-tourists-recent-tours',
  templateUrl: './tourists-recent-tours.component.html',
  styleUrls: ['./tourists-recent-tours.component.css']
})
export class TouristsRecentToursComponent implements OnInit {
  @Input() userId!: number | null;

  loading = false;
  tours: PublishedTour[] = [];

  constructor() {}

  ngOnInit(): void {
    this.tours = [];
    this.loading = false;
  }
}
