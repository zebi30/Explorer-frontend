import { Component, EventEmitter, Input, OnChanges, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Blog } from '../model/blog.model';
import { BlogService } from '../blog.service';
import { BlogStatus } from '../model/blog-status.enum';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { debounceTime, switchMap } from 'rxjs/operators';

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
        city: this.blog.location?.city,
        country: this.blog.location?.country,
        region: this.blog.location?.region
      });

      if (this.blog.location) {
        this.latitude = this.blog.location.latitude;
        this.longitude = this.blog.location.longitude;
      }

      this.parseExistingContent(this.blog.description);
    }
  }

  private parseExistingContent(description: string): void {
    try {
      const parsed = JSON.parse(description);
      if (Array.isArray(parsed)) {
        this.contentBlocks = parsed.map(block => ({
          ...block,
          id: this.generateId()
        }));
        setTimeout(() => {
          this.contentBlocks.forEach(block => {
            if (block.type === 'text') {
              const editor = document.getElementById('editor-' + block.id);
              if (editor) {
                editor.innerHTML = block.content;
              }
            }
          });
        }, 0);
      } else {
        this.contentBlocks = [{ type: 'text', content: description, id: this.generateId() }];
        setTimeout(() => {
          const editor = document.getElementById('editor-' + this.contentBlocks[0].id);
          if (editor) {
            editor.innerHTML = description;
          }
        }, 0);
      }
    } catch {
      this.contentBlocks = [{ type: 'text', content: description, id: this.generateId() }];
      setTimeout(() => {
        const editor = document.getElementById('editor-' + this.contentBlocks[0].id);
        if (editor) {
          editor.innerHTML = description;
        }
      }, 0);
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
    this.showPreview = !this.showPreview;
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

  private buildDescriptionPayload(): string {
    return JSON.stringify(this.contentBlocks.map(block => ({
      type: block.type,
      content: block.type === 'text' ? block.content : 'IMAGE_PLACEHOLDER'
    })));
  }

  addBlog(status: BlogStatus): void {
    const formData = new FormData();
    formData.append("title", this.blogForm.value.title || "");
    formData.append("description", this.buildDescriptionPayload());
    formData.append("status", status.toString());
    formData.append("location", this.buildLocationPayload());

    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        formData.append("images", block.file);
      }
    });

    this.service.addBlog(formData).subscribe({
      next: () => {
        this.blogUpdated.emit();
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
    blogFormData.append("description", this.buildDescriptionPayload());
    blogFormData.append("status", this.blog.status.toString());
    blogFormData.append("location", this.buildLocationPayload());
    
    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        blogFormData.append("images", block.file);
      }
    });

    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: () => {
        this.blogUpdated.emit(); 
        this.router.navigate(['/blog']);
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
    blogFormData.append("location", this.buildLocationPayload());

    this.contentBlocks.forEach((block) => {
      if (block.type === 'image' && block.file) {
        blogFormData.append("images", block.file);
      }
    });
    
    this.service.updateBlog(this.blog.id, blogFormData).subscribe({
      next: () => {
        this.blogUpdated.emit();
        this.router.navigate(['/blog']);
      },
      error: (err) => {
        console.error('Error while publishing blog:', err);
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/blog']);
  }
}