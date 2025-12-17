import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogListComponent } from './blog-list/blog-list.component';
import { BlogDetailsComponent } from './blog-details/blog-details.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BlogFormComponent } from './blog-form/blog-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { MarkdownModule } from 'ngx-markdown';

@NgModule({
  declarations: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,    
    MaterialModule,
    MarkdownModule.forChild()
  ],
  exports: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent
  ]
})
export class BlogModule { }
