import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TouristEquipmentComponent } from './tourist-equipment/tourist-equipment.component';
import { AddEquipmentDialogComponent } from './tourist-equipment/add-equipment-dialog.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';

@NgModule({
  declarations: [TouristEquipmentComponent, AddEquipmentDialogComponent],
  imports: [CommonModule, MaterialModule],
  exports: [TouristEquipmentComponent]
})
export class TourExecutionModule { }
