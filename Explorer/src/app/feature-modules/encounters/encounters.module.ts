
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../shared/shared.module';
import { ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../infrastructure/material/material.module';
import { ChallengeListComponent } from './challenge-list/challenge-list.component';
import { ChallengeDetailsComponent } from './challenge-details/challenge-details.component';
import { ChallengeFormComponent } from './challenge-form/challenge-form.component';
import { ChallengeMapComponent } from './challenge-map/challenge-map.component';
import { ManageChallengesComponent } from './manage-challenges/manage-challenges.component';
import { TouristProfileComponent } from './tourist-profile/tourist-profile.component';
import { TouristEncountersComponent } from './tourist-encounters/tourist-encounters.component';
import { TouristChallengeFormComponent } from './tourist-challenge-form/tourist-challenge-form.component';
import { AdminChallengeApprovalComponent } from './admin-challenge-approval/admin-challenge-approval.component';

@NgModule({
  declarations: [
    ChallengeListComponent,
    ChallengeDetailsComponent,
    ChallengeFormComponent,
    ChallengeMapComponent,
    ManageChallengesComponent,
    TouristProfileComponent,
    TouristEncountersComponent,
    TouristChallengeFormComponent,
    AdminChallengeApprovalComponent,
  ],
  imports: [CommonModule, ReactiveFormsModule, SharedModule, MaterialModule],
  exports: [
    ChallengeListComponent,
    ChallengeDetailsComponent,
    ChallengeFormComponent,
    ChallengeMapComponent,
    ManageChallengesComponent,
    TouristProfileComponent,
    TouristEncountersComponent,
    TouristChallengeFormComponent,
    AdminChallengeApprovalComponent,
  ],
})
export class EncountersModule {}

