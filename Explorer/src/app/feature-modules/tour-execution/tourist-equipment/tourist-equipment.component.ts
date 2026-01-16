import { Component, OnInit } from '@angular/core';
import { TourExecutionService } from '../tour-execution.service';
import { Equipment } from '../../administration/model/equipment.model';
import { TouristEquipment } from '../model/tourist-equipment.model';
import { MatDialog } from '@angular/material/dialog';
import { AddEquipmentDialogComponent } from './add-equipment-dialog.component';

@Component({
  selector: 'xp-tourist-equipment',
  templateUrl: './tourist-equipment.component.html',
  styleUrls: ['./tourist-equipment.component.scss']
})
export class TouristEquipmentComponent implements OnInit {
  myEquipment: TouristEquipment[] = [];
  allEquipment: Equipment[] = [];
  availableEquipment: Equipment[] = [];
  myEquipmentIds: Set<number> = new Set();
  loading = false;

  constructor(
    private service: TourExecutionService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadEquipment();
  }

  openAddDialog(): void {
    const dialogRef = this.dialog.open(AddEquipmentDialogComponent, {
      width: '400px',
      data: {
        allEquipment: this.availableEquipment,
        myEquipmentIds: this.myEquipmentIds
      }
    });
    dialogRef.afterClosed().subscribe((selectedIds: number[] | undefined) => {
      if (selectedIds && selectedIds.length > 0) {
        let completed = 0;
        selectedIds.forEach(id => {
          this.service.addEquipment(id).subscribe({
            next: () => {
              completed++;
              if (completed === selectedIds.length) {
                this.loadMyEquipment();
              }
            },
            error: (err) => {
              console.error('Error adding equipment:', err);
              alert('Error adding equipment: ' + (err.message || 'Unknown error'));
              completed++;
              if (completed === selectedIds.length) {
                this.loadMyEquipment();
              }
            }
          });
        });
      }
    });
  }

  loadEquipment(): void {
    this.loading = true;
    console.log('Loading all equipment and my equipment...');
    
    // Load all equipment from catalog
    this.service.getAllEquipment().subscribe({
      next: (result) => {
        console.log('All equipment loaded:', result);
        this.allEquipment = result.results || [];
        this.loadMyEquipment();
      },
      error: (err) => {
        console.error('Error loading all equipment:', err);
        this.allEquipment = [];
        this.loading = false;
      }
    });
  }

  loadMyEquipment(): void {
    console.log('Loading tourist equipment...');
    this.service.getTouristEquipment().subscribe({
      next: (result) => {
        console.log('Tourist equipment loaded:', result);
        this.myEquipment = result.results || [];
        this.myEquipmentIds = new Set(this.myEquipment.map(e => e.equipmentId));
        
        // Load available equipment for dialog
        this.loadAvailableEquipment();
      },
      error: (err) => {
        console.error('Error loading tourist equipment:', err);
        this.myEquipment = [];
        this.myEquipmentIds = new Set();
        this.loading = false;
      }
    });
  }

  loadAvailableEquipment(): void {
    this.service.getAvailableEquipment().subscribe({
      next: (result) => {
        console.log('Available equipment loaded:', result);
        this.availableEquipment = result.results || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading available equipment:', err);
        this.availableEquipment = [];
        this.loading = false;
      }
    });
  }

  removeEquipment(touristEquipment: TouristEquipment): void {
    const equipmentId = touristEquipment.equipmentId;
    
    this.service.removeEquipment(equipmentId).subscribe({
      next: () => {
        this.loadMyEquipment();
      },
      error: (err) => {
        console.error('Error removing equipment:', err);
        alert('Error removing equipment: ' + (err.message || 'Unknown error'));
      }
    });
  }
}
