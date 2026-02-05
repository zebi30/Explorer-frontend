import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EncountersService } from '../../encounters.service';
import { SocialEncounterService } from '../social-encounter.service';
import { ChallengeDto } from '../../challenge.model';
import { TouristXpProfileDto } from '../social-encounter.model';

@Component({
  selector: 'app-tourist-challenge-create',
  templateUrl: './tourist-challenge-create.component.html',
  styleUrls: ['./tourist-challenge-create.component.css']
})
export class TouristChallengeCreateComponent implements OnInit {
  xpProfile?: TouristXpProfileDto;
  errorMessage = '';

  constructor(
    private encountersService: EncountersService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
  
  }


onSaveChallenge(challenge: ChallengeDto): void {
  const challengeData: ChallengeDto = {
    title: challenge.title,
    description: challenge.description,
    latitude: challenge.latitude,
    longitude: challenge.longitude,
    status: 'Draft',
    xp: 0,
    type: 'Social'
  };


  this.encountersService.createByTourist(challengeData).subscribe({
    next: (response) => {
      this.snackBar.open('Challenge submitted for approval!', 'Close', { duration: 5000 });
      this.router.navigate(['/profile']);
    },
    error: (err) => {
      
      const errorMsg = err.error?.message || 'Failed to create challenge.';
      this.errorMessage = errorMsg;
      this.snackBar.open(errorMsg, 'Close', { duration: 5000 });
    }
  });
}


  onCancel(): void {
    this.router.navigate(['/profile']);
  }
}