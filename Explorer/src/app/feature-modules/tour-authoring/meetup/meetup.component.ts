import { Component, OnInit } from '@angular/core';
import { MeetupService } from '../meetup.service';
import { Meetup } from '../model/meetup.model';

@Component({
  selector: 'xp-meetup',
  templateUrl: './meetup.component.html',
  styleUrls: ['./meetup.component.css']
})
export class MeetupComponent implements OnInit {
  meetups: Meetup[] = [];

  constructor(private meetupService: MeetupService) { }

  ngOnInit(): void {
    this.meetupService.getMeetups().subscribe({
      next: (result) => {
        this.meetups = result.results;
        console.log('Meetups fetched successfully:', this.meetups);
      },
      error: (err) => {
        console.error('Error fetching meetups:', err);
      }
    });
  }
}
