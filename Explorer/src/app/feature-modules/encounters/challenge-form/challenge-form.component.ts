import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChallengeDto } from '../challenge.model';

@Component({
  selector: 'app-challenge-form',
  templateUrl: './challenge-form.component.html',
  styleUrls: ['./challenge-form.component.css']
})
export class ChallengeFormComponent implements OnInit {
  @Input() challenge?: ChallengeDto;
  @Output() save = new EventEmitter<ChallengeDto>();
  @Output() cancel = new EventEmitter<void>();
  @Input() hideFields: string[] = [];

  form!: FormGroup;
  errorMessage: string | null = null;

  statusOptions = ['Draft', 'Active', 'Archived'];
  typeOptions = ['Social', 'Location', 'Misc'];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      title: [this.challenge?.title || '', Validators.required],
      description: [this.challenge?.description || '', Validators.required],
      longitude: [this.challenge?.longitude || '', Validators.required],
      latitude: [this.challenge?.latitude || '', Validators.required],
      xp: [this.challenge?.xp || 0, [Validators.required, Validators.min(0)]],
      status: [this.challenge?.status || 'Draft', Validators.required],
      type: [this.challenge?.type || 'Social', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.errorMessage = null;
      console.log('ChallengeForm submit', { ...this.challenge, ...this.form.value });
      this.save.emit({ ...this.challenge, ...this.form.value });
    } else {
      this.errorMessage = 'Please fill the required fields.';
      this.form.markAllAsTouched();
      console.warn('ChallengeForm invalid', this.form.value, this.form.errors);
    }
  }
}
