import { Component, OnInit } from '@angular/core';
import { MeetupService } from '../meetup.service';
import { Meetup } from '../model/meetup.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { MatDialog } from '@angular/material/dialog';
import { MeetupInfoComponent } from '../meetup-info/meetup-info.component';

@Component({
  selector: 'xp-meetup',
  templateUrl: './meetup.component.html',
  styleUrls: ['./meetup.component.css']
})
export class MeetupComponent implements OnInit {
  meetups: Meetup[] = [];
  selectedMeetup: Meetup | null = null;
  showForm = false;
  user: User | undefined;

  constructor(
    private meetupService: MeetupService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
    public dialog: MatDialog 
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
    this.getMeetups();
  }

  getMeetups(): void {
    this.meetupService.getMeetups().subscribe({
      next: (result) => {
        this.meetups = result.results;
      },
      error: (err) => {
        console.error('Error fetching meetups:', err);
      }
    });
  }

  onEdit(meetup: Meetup): void {
    this.selectedMeetup = meetup;
    this.showForm = true;
  }

  onAdd(): void {
    this.selectedMeetup = null;
    this.showForm = true;
  }

  onDelete(id: number): void {
    if (confirm('Are you sure you want to delete this meetup?')) {
      this.meetupService.deleteMeetup(id).subscribe({
        next: () => {
          this.getMeetups();
          this.snackBar.open('Meetup deleted successfully', 'Close', { duration: 2000 });
        },
        error: (err) => {
          console.error('Error deleting meetup:', err);
          this.snackBar.open('Error deleting meetup', 'Close', { duration: 2000 });
        }
      });
    }
  }

  handleFormClose(): void {
    this.showForm = false;
    this.getMeetups();
  }

  onShowDetails(meetup: Meetup): void {
    this.dialog.open(MeetupInfoComponent, {
      data: meetup,
      width: '600px', 
    });
  }
}
