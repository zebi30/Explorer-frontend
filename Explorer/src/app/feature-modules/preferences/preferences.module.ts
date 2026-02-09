import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { PreferencesOnboardingWizardComponent } from './preferences-onboarding-wizard/preferences-onboarding-wizard.component';
import { PreferencesPageComponent } from './preferences-page/preferences-page.component';
import { RecommendedToursSectionComponent } from './recommended-tours-section/recommended-tours-section.component';

@NgModule({
  declarations: [
    PreferencesOnboardingWizardComponent,
    PreferencesPageComponent,
    RecommendedToursSectionComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MaterialModule
  ],
  exports: [
    PreferencesPageComponent,
    RecommendedToursSectionComponent
  ]
})
export class PreferencesModule { }
