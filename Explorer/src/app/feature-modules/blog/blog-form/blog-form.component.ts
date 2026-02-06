import { Component, EventEmitter, Input, OnChanges, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';
import { BlogStatus } from '../model/blog-status.enum';
import { BlogLocation } from '../model/blog-location.model';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { debounceTime, switchMap } from 'rxjs/operators';
import { environment } from 'src/env/environment';

interface ContentBlock {
  type: 'text' | 'image';
  content: string;
  file?: File;
  id: string;
}

@Component({
  selector: 'xp-blog-form',
  templateUrl: './blog-form.component.html',
  styleUrls: ['./blog-form.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class BlogFormComponent implements OnInit, OnChanges {

  @Output() blogUpdated = new EventEmitter<null>();
  @Input() blog?: Blog;
  @Input() shouldEdit: boolean = false;
  
  BlogStatus = BlogStatus;
  cityOptions: any[] = [];
  private latitude!: number;
  private longitude!: number;
  selectedCityOption: BlogLocation | null = null;

  contentBlocks: ContentBlock[] = [{ type: 'text', content: '', id: this.generateId() }];
  showPreview = false;

  blogForm = new FormGroup({
    title: new FormControl('', Validators.required),
    city: new FormControl(''),
    country: new FormControl(''),
    region: new FormControl('')
  });
  
  constructor(
    private service: BlogService, 
    private router: Router, 
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.initCityAutocomplete();
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private initializeForm(): void {
    this.blogForm.reset();
    this.contentBlocks = [{ type: 'text', content: '', id: this.generateId() }];

    if(this.shouldEdit && this.blog) {
      this.blogForm.patchValue({
        title: this.blog.title,
        city: this.blog.location?.city || '',
        country: this.blog.location?.country || '',
        region: this.blog.location?.region || ''
      });

      if (this.blog.location) {
        this.latitude = this.blog.location.latitude;
        this.longitude = this.blog.location.longitude;
        this.selectedCityOption = {
          city: this.blog.location.city,
          country: this.blog.location.country,
          region: this.blog.location.region,
          latitude: this.blog.location.latitude,
          longitude: this.blog.location.longitude
        };
      }

      this.parseExistingContent(this.blog.description);

      const hasImagesInBlocks = this.contentBlocks.some(b => b.type === 'image');
      if (!hasImagesInBlocks && this.blog.images && this.blog.images.length > 0) {
        this.blog.images.forEach(imageUrl => {
          const fullUrl = imageUrl.startsWith('http') ? imageUrl : `${environment.apiRoot}${imageUrl}`;
          this.contentBlocks.push({ type: 'image', content: fullUrl, id: this.generateId() });
        });
      }
    } else {
      this.contentBlocks = [{ type: 'text', content: '', id: this.generateId() }];
    }
    setTimeout(() => {
      this.contentBlocks.forEach(block => {
        if (block.type === 'text') {
          const el = document.getElementById('editor-' + block.id);
          if (el) el.innerHTML = block.content || '';
        }
      });
    });
  }

  private parseExistingContent(description: string): void {
    try {
      const parsed = JSON.parse(description);

      if (Array.isArray(parsed)) {
        this.contentBlocks = parsed.map(block => {
          let finalContent = block.content || '';
          if (block.type === 'image' && finalContent && !finalContent.startsWith('data:') && !finalContent.startsWith('http')) {
            finalContent = `${environment.apiRoot}${finalContent}`;
          }

          return {
            type: block.type,
            content: finalContent,
            id: this.generateId()
          };
        });
      } else {
        this.contentBlocks = [{ type: 'text', content: description, id: this.generateId() }];
      }
    } catch {
      this.contentBlocks = [{ type: 'text', content: description, id: this.generateId() }];
    }
  }

  private initCityAutocomplete(): void {
    this.blogForm.controls.city.valueChanges.pipe(
      debounceTime(400),
      switchMap(query =>
        this.http.get<any>('https://photon.komoot.io/api/', {
          params: { q: query || '', limit: 5 }
        })
      )
    ).subscribe(res => {
      this.cityOptions = res.features.map((f: any) => {
        const latitude = Number(f.geometry.coordinates[1]);
        const longitude = Number(f.geometry.coordinates[0]);
        return {
          label: `${f.properties.name}, ${f.properties.country}`,
          city: f.properties.name,
          country: f.properties.country,
          region: f.properties.state,
          latitude,
          longitude
        };
      });
    });
  }

  ngOnChanges(): void {
    this.initializeForm();
  }

  onCitySelected(option: BlogLocation): void {
    const latitude = Number(option.latitude);
    const longitude = Number(option.longitude);

    if (!this.isValidCoordinates(latitude, longitude)) {
      console.error('Invalid coordinates from city selection:', option);
      return;
    }

    this.selectedCityOption = {
      ...option,
      latitude,
      longitude
    };

    this.blogForm.patchValue({
      city: option.city,
      country: option.country,
      region: option.region
    });

    this.latitude = latitude;
    this.longitude = longitude;
  }

  addTextBlock(index: number): void {
    this.contentBlocks.splice(index + 1, 0, { 
      type: 'text', 
      content: '', 
      id: this.generateId()
    });
  }

  addImageBlock(index: number, file: File): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.contentBlocks.splice(index + 1, 0, { 
        type: 'image', 
        content: e.target.result,
        file: file,
        id: this.generateId() 
      });
    };
    reader.readAsDataURL(file);
  }

  removeBlock(index: number): void {
    if (this.contentBlocks.length > 1) {
      this.contentBlocks.splice(index, 1);
    }
  }

  onImageSelected(event: any, index: number): void {
    const file = event.target.files[0];
    if (file) {
      this.addImageBlock(index, file);
    }
  }

  onDrop(event: DragEvent, index: number): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        this.addImageBlock(index, file);
      }
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  execCommand(command: string, value?: string): void {
    document.execCommand(command, false, value || '');
  }

  isCommandActive(command: string): boolean {
    try {
      return document.queryCommandState(command);
    } catch {
      return false;
    }
  }

  insertLink(): void {
    const url = window.prompt('Enter URL:');
    if (url) {
      this.execCommand('createLink', url);
    }
  }

  onContentInput(block: ContentBlock, event: any): void {
    block.content = event.target.innerHTML;
  }

  togglePreview(): void {
    if (!this.showPreview) {
      this.syncEditorsToBlocks();
    }
    this.showPreview = !this.showPreview;
    if (!this.showPreview) {
      setTimeout(() => {
        this.contentBlocks.forEach(block => {
          if (block.type === 'text') {
            const el = document.getElementById('editor-' + block.id);
            if (el) {
              el.innerHTML = block.content || '';
            }
          }
        });
      });
    }
  }

  private buildLocationPayload() {
    if (!this.selectedCityOption) {
      return JSON.stringify({
        city: '',
        country: '',
        region: '',
        latitude: 0,
        longitude: 0
      });
    }

    return JSON.stringify({
      city: this.selectedCityOption.city,
      country: this.selectedCityOption.country,
      region: this.selectedCityOption.region,
      latitude: this.selectedCityOption.latitude,
      longitude: this.selectedCityOption.longitude
    });
  }

  private buildDescriptionPayload(): string {
    return JSON.stringify(this.contentBlocks.map(block => {
      if (block.type === 'image') {
        const relativePath = block.content.replace(environment.apiRoot, '');
        return {
          type: 'image',
          content: relativePath 
        };
      }
      return {
        type: 'text',
        content: block.content
      };
    }));
  }

  private appendLocationToFormData(formData: FormData) {
    if (!this.selectedCityOption) return;

    if (!this.isValidCoordinates(this.selectedCityOption.latitude, this.selectedCityOption.longitude)) {
      console.error('Invalid coordinates selected:', this.selectedCityOption);
      return;
    }

    formData.append("city", this.selectedCityOption.city);
    formData.append("country", this.selectedCityOption.country);
    formData.append("region", this.selectedCityOption.region || '');
    formData.append("latitude", this.selectedCityOption.latitude.toString());
    formData.append("longitude", this.selectedCityOption.longitude.toString());
  }

  private isValidCoordinates(latitude: number, longitude: number): boolean {
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return false;
    if (latitude < -90 || latitude > 90) return false;
    if (longitude < -180 || longitude > 180) return false;
    return true;
  }

  addBlog(status: BlogStatus): void {
    this.syncEditorsToBlocks();
    if (this.blogForm.invalid) {
      this.blogForm.markAllAsTouched();
      console.error('Blog form is invalid. Title is required.');
      return;
    }
    if (!this.contentBlocks.some(b => b.type === 'text' && b.content?.trim())) {
      console.error('Blog content is empty.');
      return;
    }
    if (this.selectedCityOption && !this.isValidCoordinates(this.selectedCityOption.latitude, this.selectedCityOption.longitude)) {
      console.error('Invalid coordinates selected, please reselect the city.');
      return;
    }

    const formData = new FormData();
    formData.append("title", this.blogForm.value.title || "");
    formData.append("description", this.buildDescriptionPayload());
    formData.append("status", status.toString());
    this.appendLocationToFormData(formData);

    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        formData.append("images", block.file);
      }
    });

    this.service.addBlog(formData).subscribe({
      next: (response: any) => {
        this.blogUpdated.emit();
        window.location.href = '/blog?tab=myposts'; 
      },
      error: (err) => {
        const details = err?.error?.details || err?.error?.message || err?.message;
        console.error('Error while adding blog:', details, err);
      }
    });
  }

  private syncEditorsToBlocks(): void {
    this.contentBlocks.forEach(block => {
      if (block.type === 'text') {
        const editor = document.getElementById('editor-' + block.id);
        if (editor) {
          block.content = editor.innerHTML;
        }
      }
    });
  }

  updateBlog(): void {
    if (!this.blog) {
      console.error("No blog to update!");
      return;
    }

    this.syncEditorsToBlocks();

    const blogFormData = new FormData();
    blogFormData.append("title", this.blogForm.value.title || this.blog.title);
    blogFormData.append("description", this.buildDescriptionPayload());
    blogFormData.append("status", this.blog.status.toString());
    this.appendLocationToFormData(blogFormData);
    
    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        blogFormData.append("images", block.file);
      }
    });

    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: () => {
        window.location.href = `/blog/${this.blog!.id}`;
      },
      error: (err) => {
        console.error('Error while updating blog:', err);
      }
    });
  }

  publishDraftBlog(): void {
    if (!this.blog) {
      console.error("No blog to publish!");
      return;
    }
    
    const blogFormData = new FormData();
    blogFormData.append("title", this.blogForm.value.title || this.blog.title);
    blogFormData.append("description", this.buildDescriptionPayload());
    blogFormData.append("status", "1");
    this.appendLocationToFormData(blogFormData);

    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        blogFormData.append("images", block.file);
      }
    });
    
    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: () => {
        window.location.href = `/blog/${this.blog!.id}`;
      },
      error: (err) => {
        console.error('Error while publishing blog:', err);
      }
    });
  }

  cancel(): void {
    if (this.shouldEdit && this.blog) {
      window.location.href = `/blog/${this.blog.id}`;
    } else {
      this.router.navigate(['/blog']);
    }
  }
}
