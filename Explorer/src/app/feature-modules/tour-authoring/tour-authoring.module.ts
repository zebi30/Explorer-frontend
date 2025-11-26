import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { MarkdownModule } from 'ngx-markdown';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { TourComponent } from './authoring/tours/tour.component';
import { TourFormComponent } from './authoring/tour-form/tour-form.component';
import { AuthorQuizEditComponent, AuthorQuizListComponent } from './authoring/quizzes';
import { MeetupComponent } from './meetup/meetup.component';
import { MeetupFormComponent } from './meetup-form/meetup-form.component';
import { MeetupInfoComponent } from './meetup-info/meetup-info.component';

const routes: Routes = [
  { path: 'meetups', component: MeetupComponent },
];

@NgModule({
  declarations: [
    MeetupComponent,
    MeetupFormComponent,
    MeetupInfoComponent,
    TourComponent,
    TourFormComponent,
    AuthorQuizListComponent,
    AuthorQuizEditComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
    MarkdownModule.forChild(),
    MaterialModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatDialogModule,
    MatButtonModule,
    MatToolbarModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatCheckboxModule
  ],
  exports: [
    TourComponent,
    TourFormComponent,
    AuthorQuizListComponent,
    AuthorQuizEditComponent,
    MeetupComponent
  ]
})
export class TourAuthoringModule { }
