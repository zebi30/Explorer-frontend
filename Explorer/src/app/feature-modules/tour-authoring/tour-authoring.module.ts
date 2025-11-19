import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MeetupComponent } from './meetup/meetup.component';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { path: 'meetups', component: MeetupComponent },
];

@NgModule({
  declarations: [
    MeetupComponent
  ],
  imports: [
    CommonModule,
    RouterModule.forChild(routes)
  ],
  exports: [
    MeetupComponent
  ]
})
export class TourAuthoringModule { }
