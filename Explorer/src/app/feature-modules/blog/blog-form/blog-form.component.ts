import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';
import { BlogStatus } from '../model/blog-status.enum';

@Component({
  selector: 'xp-blog-form',
  templateUrl: './blog-form.component.html',
  styleUrls: ['./blog-form.component.css']
})
export class BlogFormComponent implements OnInit, OnChanges {

  @Output() blogUpdated = new EventEmitter<null>();
  @Input() blog?: Blog;
  @Input() shouldEdit: boolean = false;
  selectedImages: File[] = [];
  BlogStatus = BlogStatus;
  
  constructor(private service: BlogService) {
  }

  ngOnInit(): void {
    this.initializeForm();
  }

  private initializeForm(): void {
    this.blogForm.reset();
    if(this.shouldEdit && this.blog) {
      this.blogForm.patchValue(this.blog);
    }
  }

  ngOnChanges(): void {
    this.initializeForm();
  }

  blogForm = new FormGroup({
    title: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
  });

  addBlog(status: BlogStatus): void {
    const formData = new FormData();
    formData.append("title", this.blogForm.value.title || "");
    formData.append("description", this.blogForm.value.description || "");
    formData.append("status", status.toString());

    this.selectedImages.forEach((file) => {
      formData.append("images", file);
    });

    this.service.addBlog(formData).subscribe({
      next: () => {
        this.blogUpdated.emit();
        this.blogForm.reset();
        this.selectedImages = [];
      },
      error: (err) => {
        console.error('Error while adding blog:', err);
      }
    });
  }

updateBlog(): void {
  if (!this.blog) {
    console.error("No blog to update!");
    return;
  }

  const updatedBlog: any = {
    id: this.blog.id,
    userId: this.blog.userId,
    title: this.blogForm.value.title || this.blog.title,
    description: this.blogForm.value.description || this.blog.description,
    createdAt: this.blog.createdAt,
    images: this.blog.images || [],
    status: this.blog.status
  };
  
  this.service.updateBlog(updatedBlog).subscribe({
    next: () => {
      this.blogUpdated.emit(); 
    },
    error: (err) => {
      console.error('Error while updating blog:', err);
      console.error('Full error:', err);
    }
  });
}
  
  onImagesSelected(event: any): void {
    this.selectedImages = Array.from(event.target.files);
  }
}
