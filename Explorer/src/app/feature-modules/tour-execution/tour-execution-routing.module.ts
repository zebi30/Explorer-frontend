import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JournalListComponent } from './journal/journal-list/journal-list.component'; 
import { JournalFormComponent } from './journal/journal-form/journal-form.component'; 
import { TourSearchByDistanceComponent } from './tour-search-by-distance/tour-search-by-distance.component';
import { AuthGuard } from 'src/app/infrastructure/auth/auth.guard';
const routes: Routes = [
  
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
  },
  {
    path: 'search-by-distance',
    component: TourSearchByDistanceComponent,
    canActivate: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TourExecutionRoutingModule { }
