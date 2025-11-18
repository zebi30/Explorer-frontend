import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';

@Component({
  selector: 'xp-blog-form',
  templateUrl: './blog-form.component.html',
  styleUrls: ['./blog-form.component.css']
})
export class BlogFormComponent implements OnChanges {

  @Output() blogUpdated = new EventEmitter<null>();
  @Input() blog: Blog;
  @Input() shouldEdit: boolean = false;

  constructor(private service: BlogService) {
  }

  ngOnChanges(): void {
    this.blogForm.reset();
    if(this.shouldEdit) {
      this.blogForm.patchValue(this.blog);
    }
  }

  blogForm = new FormGroup({
    title: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
  });

  updateBlog(): void {
    const updatedBlog: Blog = {
      ...this.blog,
      title: this.blogForm.value.title || this.blog.title,
      description: this.blogForm.value.description || this.blog.description
    };

    this.service.updateBlog(updatedBlog).subscribe({
      next: () => {
        this.blogUpdated.emit(); 
      },
      error: (err) => {
        console.error('Error while updating blog:', err);
      }
    });
  }  
}
