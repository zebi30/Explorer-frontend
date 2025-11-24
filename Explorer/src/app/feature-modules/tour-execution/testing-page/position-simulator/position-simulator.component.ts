import { Component } from '@angular/core'; 


@Component({
  selector: 'xp-position-simulator',
  templateUrl: './position-simulator.component.html',
  styleUrls: ['./position-simulator.component.css']
})
export class PositionSimulatorComponent {
  kanjizaCenter: [number, number] = [46.066, 20.050];
  zoomLevel: number = 16;
}
