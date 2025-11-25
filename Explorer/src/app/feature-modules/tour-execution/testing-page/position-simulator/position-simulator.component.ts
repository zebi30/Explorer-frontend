import { Component } from '@angular/core'; 


@Component({
  selector: 'xp-position-simulator',
  templateUrl: './position-simulator.component.html',
  styleUrls: ['./position-simulator.component.css']
})
export class PositionSimulatorComponent {
  kanjizaCenter: [number, number] = [46.066, 20.050];
  zoomLevel: number = 16;
  selectedCoords: { lat: number, lng: number } | null = null;

  onMapClicked(coords: { lat: number, lng: number }): void {
    this.selectedCoords = coords;
    console.log('Selected Coordinates:', this.selectedCoords);
  }

  confirmPosition(): void {
    if (this.selectedCoords) {
      // Ovde trebam ubaciti i logiku za slanje koordianta na backend 
      alert(`Position confirmed: Lat: ${this.selectedCoords.lat}, Lng: ${this.selectedCoords.lng}`);
    } else {
      alert('No position selected.');
    }
  }
}
