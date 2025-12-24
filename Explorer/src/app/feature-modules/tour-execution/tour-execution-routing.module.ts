import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JournalListComponent } from './journal/journal-list/journal-list.component'; 
import { JournalFormComponent } from './journal/journal-form/journal-form.component';
import { TourStartComponent } from './tour-start/tour-start.component';
import { AuthGuard } from 'src/app/infrastructure/auth/auth.guard';

const routes: Routes = [
  { 
    path: 'tour-start/:tourId', 
    component: TourStartComponent,
    canActivate: [AuthGuard]
  },
  { 
    path: 'my-journals', 
    component: JournalListComponent 
  },
  {
    path: 'my-journals/new', 
    component: JournalFormComponent
  },
  {
    path: 'my-journals/edit/:journalId', 
    component: JournalFormComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TourExecutionRoutingModule { }