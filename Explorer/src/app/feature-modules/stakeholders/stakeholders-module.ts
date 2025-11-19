import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { ReviewAppComponent } from './review-app/review-app.component';
import { ReviewAppAdminComponent } from './review-app-admin/review-app-admin.component';

@NgModule({
  declarations: [
    ReviewAppComponent,
    ReviewAppAdminComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    MaterialModule
  ]
})
export class StakeholdersModule { }
