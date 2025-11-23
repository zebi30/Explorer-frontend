import { Component, EventEmitter, Input, OnChanges, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Meetup } from '../model/meetup.model';
import { MeetupService } from '../meetup.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User } from 'src/app/infrastructure/auth/model/user.model';

@Component({
  selector: 'xp-meetup-form',
  templateUrl: './meetup-form.component.html',
  styleUrls: ['./meetup-form.component.css']
})
export class MeetupFormComponent implements OnInit, OnChanges {
  @Input() meetup: Meetup | null = null;
  @Output() meetupUpdated = new EventEmitter<void>();
  @Output() formCancelled = new EventEmitter<void>();

  meetupForm: FormGroup;
  user: User | undefined;

  constructor(
    private fb: FormBuilder,
    private meetupService: MeetupService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {
    this.meetupForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      eventDate: [new Date(), Validators.required],
      latitude: [0, [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: [0, [Validators.required, Validators.min(-180), Validators.max(180)]],
    });
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
    this.updateForm();
  }

  ngOnChanges(): void {
    this.updateForm();
  }

  updateForm(): void {
    if (this.meetup) {
      this.meetupForm.patchValue({
        name: this.meetup.name,
        description: this.meetup.description,
        eventDate: this.meetup.eventDate,
        latitude: this.meetup.latitude,
        longitude: this.meetup.longitude,
      });
    } else {
      this.meetupForm.reset();
    }
  }

  saveMeetup(): void {
    if (this.meetupForm.invalid || !this.user) return;

    const meetupData: Meetup = {
      ...this.meetupForm.value,
      id: this.meetup?.id,
      creatorId: this.meetup ? this.meetup.creatorId : this.user.id,
      lastModified: new Date()
    };

    if (this.meetup) {
      // Update
      this.meetupService.updateMeetup(meetupData).subscribe({
        next: () => {
          this.snackBar.open('Meetup updated successfully', 'Close', { duration: 2000 });
          this.meetupUpdated.emit();
        },
        error: (err: any) => {
          console.error('Error updating meetup:', err);
          this.snackBar.open('Error updating meetup', 'Close', { duration: 2000 });
        }
      });
    } else {
      // Create
      this.meetupService.createMeetup(meetupData).subscribe({
        next: () => {
          this.snackBar.open('Meetup created successfully', 'Close', { duration: 2000 });
          this.meetupUpdated.emit();
        },
        error: (err: any) => {
          console.error('Error creating meetup:', err);
          this.snackBar.open('Error creating meetup', 'Close', { duration: 2000 });
        }
      });
    }
  }

  cancel(): void {
    this.formCancelled.emit();
  }
}
