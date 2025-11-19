import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MeetupComponent } from './meetup/meetup.component';
import { MeetupFormComponent } from './meetup-form/meetup-form.component';
import { MarkdownModule } from 'ngx-markdown';
import { ReactiveFormsModule } from '@angular/forms';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatNativeDateModule } from '@angular/material/core';
import { RouterModule, Routes } from '@angular/router';
import { MatSnackBarModule } from '@angular/material/snack-bar';

const routes: Routes = [
  { path: 'meetups', component: MeetupComponent },
];

@NgModule({
  declarations: [
    MeetupComponent,
    MeetupFormComponent
  ],
  imports: [
    CommonModule,
    MarkdownModule.forRoot(),
    ReactiveFormsModule,
    MaterialModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatSnackBarModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    MeetupComponent
  ]
})
export class TourAuthoringModule { }

