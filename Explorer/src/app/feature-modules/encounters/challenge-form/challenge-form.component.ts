import { Component, EventEmitter, Input, OnInit, Output, OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChallengeDto } from '../challenge.model';

@Component({
  selector: 'app-challenge-form',
  templateUrl: './challenge-form.component.html',
  styleUrls: ['./challenge-form.component.css']
})
export class ChallengeFormComponent implements OnInit, OnChanges {
  @Input() challenge?: ChallengeDto;
  @Output() save = new EventEmitter<ChallengeDto>();
  @Output() cancel = new EventEmitter<void>();

  @Input() hideFields: string[] = [];


  @Output() imageSelected = new EventEmitter<File>();

  form!: FormGroup;
  errorMessage: string | null = null;
  selectedImage: File | null = null;
  imagePreview: string | null = null;

  statusOptions = ['Draft', 'Active', 'Archived'];
  typeOptions = ['Social', 'Location', 'Misc'];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.initForm();
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    // Reset selected image and preview when challenge input changes
    if (changes['challenge'] && !changes['challenge'].firstChange) {
      this.selectedImage = null;
      this.imagePreview = null;
      this.errorMessage = null;
      this.initForm();
    }
  }
  
  private initForm(): void {
    this.form = this.fb.group({
      title: [this.challenge?.title || '', Validators.required],
      description: [this.challenge?.description || '', Validators.required],
      longitude: [this.challenge?.longitude || '', Validators.required],
      latitude: [this.challenge?.latitude || '', Validators.required],
      xp: [this.challenge?.xp || 0, [Validators.required, Validators.min(0)]],
      status: [this.challenge?.status || 'Draft', Validators.required],
      type: [this.challenge?.type || 'Social', Validators.required],
      imagePath: [this.challenge?.imagePath || ''],
      activationRadiusMeters: [this.challenge?.activationRadiusMeters || 50, [Validators.min(10), Validators.max(500)]]
    });

    // Set image preview if editing existing challenge with image
    console.log('Challenge received in form:', this.challenge);
    console.log('ImagePath value:', this.challenge?.imagePath);
    if (this.challenge?.imagePath) {
      this.imagePreview = this.challenge.imagePath;
      console.log('Setting imagePreview to:', this.imagePreview);
    }
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      if (!file.type.match(/image\/(jpeg|jpg|png)/)) {
        this.errorMessage = 'Please select a valid image file (JPG or PNG)';
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Image size must be less than 5MB';
        return;
      }
      
      this.selectedImage = file;
      this.errorMessage = null;
      
      // Emit image immediately when selected
      this.imageSelected.emit(file);
      console.log('Image selected and emitted:', file.name);
      
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.imagePreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.selectedImage = null;
    this.imagePreview = null;
    this.form.patchValue({ imagePath: '' });
    // Emit null to clear the image in parent component
    this.imageSelected.emit(null as any);
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.errorMessage = null;
      console.log('ChallengeForm submit', { ...this.challenge, ...this.form.value });
      
      // No need to emit file here anymore - already emitted in onImageSelected
      
      this.save.emit({ ...this.challenge, ...this.form.value });
    } else {
      this.errorMessage = 'Please fill the required fields.';
      this.form.markAllAsTouched();
      console.warn('ChallengeForm invalid', this.form.value, this.form.errors);
    }
  }
}
