import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Meetup } from '../model/meetup.model';

@Component({
  selector: 'xp-meetup-info',
  templateUrl: './meetup-info.component.html',
  styleUrls: ['./meetup-info.component.css']
})
export class MeetupInfoComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public meetup: Meetup) {}
}
