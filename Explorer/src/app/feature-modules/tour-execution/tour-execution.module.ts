import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProblemListComponent } from './problem-list/problem-list.component';
import { ProblemFormComponent } from './problem-form/problem-form.component';
import { TouristQuizListComponent } from './quizzes/tourist-quiz-list.component';
import { TouristQuizSolveComponent } from './quizzes/tourist-quiz-solve.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReactiveFormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    ProblemListComponent,
    ProblemFormComponent,
    TouristQuizListComponent,
    TouristQuizSolveComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    ReactiveFormsModule
  ],
  exports: [
    ProblemListComponent,
    ProblemFormComponent,
    TouristQuizListComponent,
    TouristQuizSolveComponent
  ]
})
export class TourExecutionModule { }
