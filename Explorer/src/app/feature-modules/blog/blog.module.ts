import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogListComponent } from './blog-list/blog-list.component';
import { BlogDetailsComponent } from './blog-details/blog-details.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BlogFormComponent } from './blog-form/blog-form.component';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { MarkdownModule } from 'ngx-markdown';
import { BlogCreationComponent } from './blog-creation/blog-creation/blog-creation.component';
import { AdminCommentReportsComponent } from './comment-report-admin/comment-report-admin.component';
import { MatTabsModule } from '@angular/material/tabs';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { BlogBookmarkedComponent } from './blog-bookmarked/blog-bookmarked.component';

@NgModule({
  declarations: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent,
    BlogCreationComponent,
    AdminCommentReportsComponent,
    BlogBookmarkedComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,    
    MaterialModule,
    MarkdownModule.forChild(),
    FormsModule,
    MatTabsModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule
  ],
  exports: [
    BlogListComponent,
    BlogDetailsComponent,
    BlogFormComponent
  ]
})
export class BlogModule { }
