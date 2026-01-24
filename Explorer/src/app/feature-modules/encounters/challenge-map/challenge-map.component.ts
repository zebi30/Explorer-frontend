import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ChallengeDto } from '../challenge.model';
import { EncountersService } from '../encounters.service';

@Component({
  selector: 'app-challenge-map',
  templateUrl: './challenge-map.component.html',
  styleUrls: ['./challenge-map.component.css']
})
export class ChallengeMapComponent implements OnInit {
  @Input() onlyActive = true;
  challenges: ChallengeDto[] = [];
  loading = false;
  error = '';
  mapCenter: [number, number] = [45.2396, 19.8227];
  mapZoom = 13;

  constructor(private encountersService: EncountersService) {}

  ngOnInit(): void {
    this.fetchChallenges();
  }

  fetchChallenges(): void {
    this.loading = true;
    this.encountersService.getAll().subscribe({
      next: (data) => {
        this.challenges = this.onlyActive ? data.filter(c => c.status === 'Active') : data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Error loading challenges.';
        this.loading = false;
      }
    });
  }
  
  getMapMarkers() {
    return this.challenges.map(c => ({
      latitude: c.latitude,
      longitude: c.longitude,
      name: c.title,
      description: c.description
    }));
  }
}
