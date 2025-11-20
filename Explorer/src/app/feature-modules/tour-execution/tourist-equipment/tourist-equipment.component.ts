import { Component, OnInit } from '@angular/core';
import { TourExecutionService } from '../tour-execution.service';
import { Equipment } from '../../administration/model/equipment.model';
import { MatDialog } from '@angular/material/dialog';
import { AddEquipmentDialogComponent } from './add-equipment-dialog.component';

@Component({
  selector: 'xp-tourist-equipment',
  templateUrl: './tourist-equipment.component.html',
  styleUrls: ['./tourist-equipment.component.css']
})
export class TouristEquipmentComponent implements OnInit {
  allEquipment: Equipment[] = [];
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
        allEquipment: this.allEquipment,
        myEquipmentIds: this.myEquipmentIds
      }
    });
    dialogRef.afterClosed().subscribe((selectedIds: number[] | undefined) => {
      if (selectedIds && selectedIds.length > 0) {
        selectedIds.forEach(id => {
          this.service.addEquipment(id).subscribe({
            next: () => {
              this.myEquipmentIds.add(id);
            },
            error: (err) => {
              console.error('Error adding equipment:', err);
              alert('Error adding equipment: ' + (err.message || 'Unknown error'));
            }
          });
        });
      }
    });
  }

  loadEquipment(): void {
    this.loading = true;
    console.log('Loading all equipment...');
    
    this.service.getAllEquipment().subscribe({
      next: (result) => {
        console.log('All equipment loaded:', result);
        this.allEquipment = result.results || [];
        this.loading = false;
        this.loadMyEquipment();
      },
      error: (err) => {
        console.error('Error loading all equipment:', err);
        alert('Error loading equipment: ' + (err.message || 'Unknown error'));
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
        const myEquipment = result.results || [];
        this.myEquipmentIds = new Set(myEquipment.map((e: any) => e.equipmentId));
      },
      error: (err) => {
        console.error('Error loading tourist equipment:', err);
        this.myEquipmentIds = new Set();
      }
    });
  }

  hasEquipment(equipmentId: number): boolean {
    return this.myEquipmentIds.has(equipmentId);
  }

  removeEquipment(equipment: Equipment): void {
    const equipmentId = equipment.id || 0;
    
    this.service.removeEquipment(equipmentId).subscribe({
      next: () => {
        this.myEquipmentIds.delete(equipmentId);
      },
      error: (err) => {
        console.error('Error removing equipment:', err);
        alert('Error removing equipment: ' + (err.message || 'Unknown error'));
      }
    });
  }

  get myEquipment(): Equipment[] {
    return this.allEquipment.filter(e => this.hasEquipment(e.id || 0));
  }
}
