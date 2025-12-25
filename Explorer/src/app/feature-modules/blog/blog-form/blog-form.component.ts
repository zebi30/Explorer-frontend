import { Component, EventEmitter, Inject, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';
import { BlogStatus } from '../model/blog-status.enum';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { debounceTime, switchMap } from 'rxjs/operators';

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

  cityOptions: any[] = [];
  private latitude!: number;
  private longitude!: number;

  blogForm = new FormGroup({
    title: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required),
    city: new FormControl(''),
    country: new FormControl(''),
    region: new FormControl('')
  });
  
  constructor(private service: BlogService, private router: Router, private http: HttpClient) {
  }

  ngOnInit(): void {
    this.initializeForm();
    this.initCityAutocomplete();
  }

  private initializeForm(): void {
    this.blogForm.reset();
    if(this.shouldEdit && this.blog) {
      this.blogForm.patchValue({
        title: this.blog.title,
        description: this.blog.description,
        city: this.blog.location?.city,
        country: this.blog.location?.country,
        region: this.blog.location?.region
      });

      if (this.blog.location) {
        this.latitude = this.blog.location.latitude;
        this.longitude = this.blog.location.longitude;
      }
    }
  }

  private initCityAutocomplete(): void{
    this.blogForm.controls.city.valueChanges.pipe(
      debounceTime(400),
      switchMap(query=>
        this.http.get<any>('https://photon.komoot.io/api/', {
          params: { q: query || '', limit: 5 }
        })
      )
    ).subscribe(res=> {
      this.cityOptions = res.features.map((f: any) => ({
        label: `${f.properties.name}, ${f.properties.country}`,
        city: f.properties.name,
        country: f.properties.country,
        region: f.properties.state,
        latitude: f.geometry.coordinates[1],
        longitude: f.geometry.coordinates[0]
      }));
    });
  }

  ngOnChanges(): void {
    this.initializeForm();
  }

  onCitySelected(option: any): void {
    this.blogForm.patchValue({
      city: option.city,
      country: option.country,
      region: option.region
    });
    this.latitude = option.latitude;
    this.longitude = option.longitude;
  }

  private buildLocationPayload() {
    return JSON.stringify({
      city: this.blogForm.value.city,
      country: this.blogForm.value.country,
      region: this.blogForm.value.region,
      latitude: this.latitude,
      longitude: this.longitude
    });
  }

  addBlog(status: BlogStatus): void {
    const formData = new FormData();
    formData.append("title", this.blogForm.value.title || "");
    formData.append("description", this.blogForm.value.description || "");
    formData.append("status", status.toString());
    formData.append("location", this.buildLocationPayload());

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
    blogFormData.append("location", this.buildLocationPayload());
    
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
    blogFormData.append("location", this.buildLocationPayload());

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