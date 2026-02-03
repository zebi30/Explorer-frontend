import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { Club } from '../model/club.model';

@Component({
  selector: 'xp-club-details',
  templateUrl: './club-details.component.html',
  styleUrls: ['./club-details.component.css']
})
export class ClubDetailsComponent implements OnInit {
  club: Club | undefined;
  clubId: number;

  constructor(
    private route: ActivatedRoute,
    private stakeholdersService: StakeholdersService
  ) { }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.clubId = Number(params.get('id'));
      this.getClubDetails(this.clubId);
    });
  }

  getClubDetails(clubId: number): void {
    this.stakeholdersService.getClub(clubId).subscribe({
      next: (club: Club) => {
        this.club = club;
      },
      error: (err) => {
        console.error('Error fetching club details:', err);
      }
    });
  }

  openImage(url: string): void {
    window.open(url, '_blank');
  }

}
