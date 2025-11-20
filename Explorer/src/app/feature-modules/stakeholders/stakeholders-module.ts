import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClubComponent } from './club/club.component';
import { ClubFormComponent } from './club-form/club-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms'; 

@NgModule({
  declarations: [
    ClubComponent,
    ClubFormComponent 
  ],
  imports: [
    CommonModule,
    MaterialModule,
    ReactiveFormsModule 
  ],
  exports: [
    ClubComponent
  ]
})
export class StakeholdersModule { }
