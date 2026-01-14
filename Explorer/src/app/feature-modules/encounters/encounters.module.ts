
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
import { SocialEncounterMapComponent } from './social-encounter/social-encounter-map/social-encounter-map.component';
import { ActiveSocialEncounterComponent } from './social-encounter/active-social-encounter/active-social-encounter.component';
import { SocialEncounterCompletionComponent } from './social-encounter/social-encounter-completion/social-encounter-completion.component';
import { SocialEncounterFormComponent } from './social-encounter/social-encounter-form/social-encounter-form.component';
import { ManageSocialEncountersComponent } from './manage-social-encounters/manage-social-encounters.component';
import { TouristChallengeCreateComponent } from './social-encounter/tourist-challenge-create/tourist-challenge-create.component';
@NgModule({
  declarations: [ChallengeListComponent, ChallengeDetailsComponent, ChallengeFormComponent, ChallengeMapComponent, ManageChallengesComponent, SocialEncounterMapComponent, ActiveSocialEncounterComponent, SocialEncounterCompletionComponent,  SocialEncounterMapComponent,
    SocialEncounterFormComponent, ManageSocialEncountersComponent,TouristChallengeCreateComponent   ],
  imports: [CommonModule, ReactiveFormsModule, SharedModule, MaterialModule],
  exports: [ChallengeListComponent, ChallengeDetailsComponent, ChallengeFormComponent, ChallengeMapComponent, ManageChallengesComponent,SocialEncounterMapComponent,
    ActiveSocialEncounterComponent,
    SocialEncounterCompletionComponent]
})
export class EncountersModule {}
