import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EquipmentFormComponent } from './equipment-form/equipment-form.component';
import { EquipmentComponent } from './equipment/equipment.component';
import { MaterialModule } from '../../infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { AnnualAwardsComponent } from './annual-awards/annual-awards.component';



@NgModule({
  declarations: [
    EquipmentFormComponent,
    EquipmentComponent,
    AnnualAwardsComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    ReactiveFormsModule
  ],
  exports: [
    EquipmentComponent,
    EquipmentFormComponent,
    AnnualAwardsComponent
  ]
})
export class AdministrationModule { }
