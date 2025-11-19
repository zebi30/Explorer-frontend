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

@NgModule({
  declarations: [
    JournalListComponent,
    JournalFormComponent 
  ],
  imports: [
    CommonModule,
    TourExecutionRoutingModule,
    HttpClientModule,
    FormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule
  ]
})
export class TourExecutionModule { }