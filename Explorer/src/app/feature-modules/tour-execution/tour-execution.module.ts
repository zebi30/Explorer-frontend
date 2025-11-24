import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TouristEquipmentComponent } from './tourist-equipment/tourist-equipment.component';
import { AddEquipmentDialogComponent } from './tourist-equipment/add-equipment-dialog.component';
import { ProblemListComponent } from './problem-list/problem-list.component';
import { ProblemFormComponent } from './problem-form/problem-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { PositionSimulatorComponent } from './testing-page/position-simulator/position-simulator.component';
import { SharedModule } from 'src/app/shared/shared.module';

@NgModule({
  declarations: [
    TouristEquipmentComponent,
    AddEquipmentDialogComponent,
    ProblemListComponent,
    ProblemFormComponent,
    PositionSimulatorComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    ReactiveFormsModule,
    SharedModule
  ],
  exports: [
    TouristEquipmentComponent,
    ProblemListComponent,
    ProblemFormComponent
  ]
})
export class TourExecutionModule { }