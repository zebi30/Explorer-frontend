import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogListComponent } from './blog-list/blog-list.component';
import { BlogDetailsComponent } from './blog-details/blog-details.component';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BlogFormComponent } from './blog-form/blog-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';

@NgModule({
  declarations: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,    
    MaterialModule
  ],
  exports: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent
  ]
})
export class BlogModule { }
