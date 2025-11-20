import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { StakeholdersRoutingModule } from './stakeholders-routing-module';
import { UsersListComponent } from './users-list/users-list.component';

@NgModule({
  declarations: [
    UsersListComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    StakeholdersRoutingModule
  ]
})
export class StakeholdersModule { }
