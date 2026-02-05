import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { TourExecutionRoutingModule } from './tour-execution-routing.module';
import { JournalListComponent } from './journal/journal-list/journal-list.component';
import { JournalFormComponent } from './journal/journal-form/journal-form.component';
import { FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { AddEquipmentDialogComponent } from './tourist-equipment/add-equipment-dialog.component';
import { ProblemListComponent } from './problem-list/problem-list.component';
import { ProblemFormComponent } from './problem-form/problem-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms';
import { PositionSimulatorComponent } from './testing-page/position-simulator/position-simulator.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { TouristEquipmentComponent } from './tourist-equipment/tourist-equipment.component';
import { RouterModule } from '@angular/router';
import { TourStartComponent } from './tour-start/tour-start.component';
import { TourReviewsComponent } from './tour-reviews/tour-reviews.component';
import { ProblemMessagingModule } from '../problem-messaging/problem-messaging.module';
import { TouristQuizListComponent } from './quizzes/tourist-quiz-list.component';
import { TouristQuizSolveComponent } from './quizzes/tourist-quiz-solve.component';
import { TourStartConfirmationDialogComponent } from './tour-start-confirmation-dialog/tour-start-confirmation-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';


@NgModule({
  declarations: [
    JournalListComponent,
    JournalFormComponent,
    TouristEquipmentComponent,
    AddEquipmentDialogComponent,
    ProblemListComponent,
    ProblemFormComponent,
    PositionSimulatorComponent,
    TourStartComponent,
    TourReviewsComponent,
    TouristQuizListComponent,
    TouristQuizSolveComponent,
    TourStartConfirmationDialogComponent
  ],
  imports: [
    CommonModule,
    TourExecutionRoutingModule,
    HttpClientModule,
    FormsModule,
    RouterModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MaterialModule,
    ReactiveFormsModule,
    SharedModule,
    ProblemMessagingModule
  ],
  exports: [
    TouristEquipmentComponent,
    ProblemListComponent,
    ProblemFormComponent,
    TourStartConfirmationDialogComponent
  ]
})
export class TourExecutionModule { }
