import { Component, OnInit } from '@angular/core';
import { TourExecutionService } from '../../tour-execution.service';
import { TouristPosition } from '../../model/tourist-position.model';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'xp-position-simulator',
  templateUrl: './position-simulator.component.html',
  styleUrls: ['./position-simulator.component.css']
})
export class PositionSimulatorComponent implements OnInit {
  user: User | undefined;
  kanjizaCenter: [number, number] = [46.066, 20.050];
  zoomLevel: number = 16;
  selectedCoords: { lat: number, lng: number } | null = null;

  constructor(
    private tourExecutionService: TourExecutionService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
  }

  onMapClicked(coords: { lat: number, lng: number }): void {
    this.selectedCoords = coords;
    console.log('Selected Coordinates:', this.selectedCoords);
  }

  confirmPosition(): void {
    if (this.selectedCoords && this.user) {
      const touristPosition: TouristPosition = {
        touristId: this.user.id,
        latitude: this.selectedCoords.lat,
        longitude: this.selectedCoords.lng
      };

      this.tourExecutionService.addTouristPosition(touristPosition).subscribe({
        next: (result) => {
          console.log('Position saved successfully:', result);
          this.snackBar.open('Position confirmed and saved!', 'Close', {
            duration: 3000,
          });
        },
        error: (err) => {
          console.error('Error saving position:', err);
          this.snackBar.open('There was an error saving the position.', 'Close', {
            duration: 3000,
          });
        }
      });
    } else {
      this.snackBar.open('No position selected or user not logged in.', 'Close', {
        duration: 3000,
      });
    }
  }
}
