import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersListComponent } from './users-list/users-list.component';
import { ReviewAppComponent } from './review-app/review-app.component';
import { ReviewAppAdminComponent } from './review-app-admin/review-app-admin.component';
import { ProfileComponent } from './profile/profile.component';
import { StakeholdersRoutingModule } from './stakeholders-routing.module';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ClubComponent } from './club/club.component';
import { ClubFormComponent } from './club-form/club-form.component';
import { UserProfileComponent } from './user-profile/user-profile.component';

@NgModule({
  declarations: [
    UsersListComponent,
    ReviewAppComponent,
    ReviewAppAdminComponent,
    ProfileComponent,
    ClubComponent,
    ClubFormComponent,
    UserProfileComponent
  ],
  imports: [
    CommonModule,
    StakeholdersRoutingModule,
    MaterialModule,
    ReactiveFormsModule,
    FormsModule
    ],
  exports: [
    ClubComponent

  ]
})
export class StakeholdersModule { }
