
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from '../../infrastructure/material/material.module';
import { ChallengeListComponent } from './challenge-list/challenge-list.component';
import { ChallengeDetailsComponent } from './challenge-details/challenge-details.component';
import { ChallengeFormComponent } from './challenge-form/challenge-form.component';
import { ChallengeFormDialogComponent } from './challenge-form/challenge-form-dialog.component';
import { ChallengeMapComponent } from './challenge-map/challenge-map.component';
import { ManageChallengesComponent } from './manage-challenges/manage-challenges.component';
import { SocialEncounterMapComponent } from './social-encounter/social-encounter-map/social-encounter-map.component';
import { ActiveSocialEncounterComponent } from './social-encounter/active-social-encounter/active-social-encounter.component';
import { SocialEncounterCompletionComponent } from './social-encounter/social-encounter-completion/social-encounter-completion.component';
import { SocialEncounterFormComponent } from './social-encounter/social-encounter-form/social-encounter-form.component';
import { ManageSocialEncountersComponent } from './manage-social-encounters/manage-social-encounters.component';
import { TouristChallengeCreateComponent } from './social-encounter/tourist-challenge-create/tourist-challenge-create.component';import { TouristProfileComponent } from './tourist-profile/tourist-profile.component';
import { TouristEncountersComponent } from './tourist-encounters/tourist-encounters.component';
import { TouristChallengeFormComponent } from './tourist-challenge-form/tourist-challenge-form.component';
import { AdminChallengeApprovalComponent } from './admin-challenge-approval/admin-challenge-approval.component';
import { HiddenLocationEncounterComponent } from './hidden-location-encounter/hidden-location-encounter.component';
import { LeaderboardComponent } from './leaderboard/leaderboard.component';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipsModule } from '@angular/material/chips';

@NgModule({
  declarations: [
    ChallengeListComponent,
    ChallengeDetailsComponent,
    ChallengeFormComponent,
    ChallengeFormDialogComponent,
    ChallengeMapComponent,
    ManageChallengesComponent,
    TouristProfileComponent,
    TouristEncountersComponent,
    TouristChallengeFormComponent,
    AdminChallengeApprovalComponent,

    SocialEncounterMapComponent, 
    ActiveSocialEncounterComponent, 
    SocialEncounterCompletionComponent, 
     SocialEncounterMapComponent,
    SocialEncounterFormComponent,
     ManageSocialEncountersComponent,
     TouristChallengeCreateComponent,
    LeaderboardComponent,
    HiddenLocationEncounterComponent,

  ],
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule, SharedModule, MaterialModule, MatTabsModule, MatChipsModule],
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

    ManageChallengesComponent,
    SocialEncounterMapComponent,
    ActiveSocialEncounterComponent,
    SocialEncounterCompletionComponent,

    HiddenLocationEncounterComponent,

  ],
})
export class EncountersModule {}

