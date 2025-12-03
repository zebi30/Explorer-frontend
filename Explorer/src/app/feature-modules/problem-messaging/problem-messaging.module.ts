import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageThreadComponent } from './message-thread/message-thread.component';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

@NgModule({
  declarations: [
    MessageThreadComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule
  ],
  exports: [
    MessageThreadComponent
  ]
})
export class ProblemMessagingModule { }
