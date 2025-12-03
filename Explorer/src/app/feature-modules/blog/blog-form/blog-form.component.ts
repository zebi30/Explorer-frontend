import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';
import { BlogStatus } from '../model/blog-status.enum';
import { Router } from '@angular/router';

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
  
  constructor(private service: BlogService, private router: Router) {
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

        this.router.navigate(['/blog']);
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

    const blogFormData = new FormData();
    blogFormData.append("title", this.blogForm.value.title || this.blog.title);
    blogFormData.append("description", this.blogForm.value.description || this.blog.description);
    blogFormData.append("status", this.blog.status.toString());
    
    this.selectedImages.forEach((file) => {
      blogFormData.append("images", file);
    });

    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: () => {
        this.blogUpdated.emit(); 
        this.selectedImages = [];
        this.router.navigate(['/blog']);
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

  publishDraftBlog(): void {
    if (!this.blog) {
      console.error("No blog to publish!");
      return;
    }
    
    const blogFormData = new FormData();
    blogFormData.append("title", this.blogForm.value.title || this.blog.title);
    blogFormData.append("description", this.blogForm.value.description || this.blog.description);
    blogFormData.append("status", "1");

    this.selectedImages.forEach((file) => {
      blogFormData.append("images", file);
    });
    
    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: (result) => {
        this.blogUpdated.emit();
        this.selectedImages = [];
        this.router.navigate(['/blog']);
      },
      error: (err) => {
        console.error('Error while publishing blog:', err);
      }
    });
  }

}
