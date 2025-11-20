import { Component, OnInit } from '@angular/core';
import { TourExecutionService } from '../tour-execution.service';
import { TouristEquipment } from '../model/tourist-equipment.model';

@Component({
  selector: 'xp-tourist-equipment',
  templateUrl: './tourist-equipment.component.html',
  styleUrls: ['./tourist-equipment.component.css']
})
export class TouristEquipmentComponent implements OnInit {
  myEquipment: TouristEquipment[] = [];
  loading = false;

  constructor(private service: TourExecutionService) {}

  ngOnInit(): void {
    this.loadMyEquipment();
  }

  loadMyEquipment(): void {
    this.loading = true;
    console.log('Loading tourist equipment...');
    
    this.service.getTouristEquipment().subscribe({
      next: (result) => {
        console.log('Tourist equipment loaded:', result);
        console.log('Results array:', result.results);
        this.myEquipment = result.results || [];
        console.log('My equipment:', this.myEquipment);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading tourist equipment:', err);
        alert('Error loading equipment: ' + (err.message || 'Unknown error'));
        this.myEquipment = [];
        this.loading = false;
      }
    });
  }
}
