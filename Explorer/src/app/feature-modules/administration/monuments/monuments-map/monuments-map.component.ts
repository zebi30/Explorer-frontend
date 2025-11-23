import { Component, OnInit, ViewChild } from '@angular/core';
import { Monument } from '../../model/monuments.model';
import { MonumentsService } from '../../monuments.service';
import { MapComponent } from '../../../../shared/map/map.component';
import { debounceTime, Subject } from 'rxjs';
import * as L from 'leaflet';

@Component({
  selector: 'xp-monuments-map',
  templateUrl: './monuments-map.component.html',
  styleUrls: ['./monuments-map.component.css']
})
export class MonumentsMapComponent implements OnInit {
  monuments: Monument[] = [];
  filteredMonuments: Monument[] = [];

  mapCenter: [number, number] = [44.7866, 20.4489];
  mapZoom = 12;
  mapboxKey: string = 'pk.eyJ1IjoicGF2aWNldmljdGVhIiwiYSI6ImNtaWI2cm10ZTBwemMyanNhZTA4MjUwcmQifQ.SnsX0vctBk-oH4v3SEbxCw';

  selectedMonument: Monument | null = null;
  startPoint?: {
    type: 'monument' | 'address';
    data: Monument | string;
    coords?: [number, number];
  };
  endPoint?: Monument;
  private currentLabelMarker: L.Marker | null = null;

  @ViewChild('mapRef') mapComponent!: MapComponent;

  private monumentMarkers: Map<number, L.Marker> = new Map();
  private searchSubject = new Subject<string>();
  suggestions: string[] = [];

  constructor(private monumentService: MonumentsService) { }

  ngOnInit(): void {
    this.loadMonuments();
    this.searchSubject.pipe(debounceTime(300)).subscribe(query => {
      this.mapComponent.search(query);
    });
  }

  ngAfterViewInit(): void {
    this.mapComponent.searchResults.subscribe((results: any[]) => {
      this.suggestions = results.map(r => r.display_name);
      if (results.length > 0 && this.startPoint?.type === 'address') {
        const lat = parseFloat(results[0].lat);
        const lon = parseFloat(results[0].lon);
        this.startPoint.coords = [lat, lon];
      }
    });
  }

  loadMonuments(): void {
    this.monumentService.getMonuments().subscribe({
      next: data => {
        this.monuments = data.results;
        this.filteredMonuments = [...this.monuments];
        this.displayAllMonuments();
      }
    });
  }

  focusOnMonument(mon: Monument) {
    this.startPoint = { type: 'monument', data: mon };
    this.selectedMonument = mon;
    this.updateStartInput(mon.name);

    if (!this.mapComponent?.map) return;

    const marker = mon.id !== undefined ? this.monumentMarkers.get(mon.id) : null;

    const lat = mon.locationLatitude;
    const lng = mon.locationLongitude;

    this.mapComponent.map.setView([lat, lng], 17);

    if (this.currentLabelMarker) {
      this.mapComponent.map.removeLayer(this.currentLabelMarker);
      this.currentLabelMarker = null;
    }

    const labelIcon = L.divIcon({
      className: 'monument-label',
      html: `
        <div style="
          display:inline-block;
          position: relative;
          left: 50%;
          transform: translateX(-50%) translateY(-40px);
          background: rgba(255,255,255,0.95);
          padding:4px 10px;
          border-radius:6px;
          border:1px solid #aaa;
          font-size:13px;
          font-weight: 500;
          white-space:nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.25);
          pointer-events: none;
        ">
          ${mon.name}
        </div>
      `,
      iconSize: [0, 0], 
      iconAnchor: [0, 0]
    });

    this.currentLabelMarker = L.marker([lat, lng], { icon: labelIcon }).addTo(this.mapComponent.map!);
  }


  updateStartInput(value: string) {
    const inputEl = document.getElementById('startInput') as HTMLInputElement;
    if (inputEl) inputEl.value = value;
  }

  setEnd(monument: Monument) {
    this.endPoint = monument;
  }

  createRoute() {
    if (!this.startPoint || !this.endPoint) {
      return alert('Select start and end points!');
    }

    let startCoords: [number, number] | undefined;

    if (this.startPoint.type === 'monument') {
      const mon = this.startPoint.data as Monument;
      startCoords = [mon.locationLatitude, mon.locationLongitude];
    } else {
      if (!this.startPoint.coords) {
        return alert('Address not geocoded yet.');
      }
      startCoords = this.startPoint.coords;
    }
    const endCoords: [number, number] = [this.endPoint.locationLatitude, this.endPoint.locationLongitude];

    this.mapComponent?.setRoute(startCoords, endCoords);
  }

  private displayAllMonuments() {
    if (!this.mapComponent?.map) return;
    const map = this.mapComponent.map;

    this.monuments.forEach(m => {
      const marker = L.marker([m.locationLatitude, m.locationLongitude]).addTo(map);
      if (m.id !== undefined) {
        this.monumentMarkers.set(m.id, marker);
      }
    });
  }

  onSearchInputEvent(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.startPoint = { type: 'address', data: value };
    this.searchSubject.next(value);
  }

  selectSuggestion(suggestion: string) {
    this.updateStartInput(suggestion);
    this.startPoint = { type: 'address', data: suggestion };
    this.mapComponent.search(suggestion);
    this.suggestions = [];
  }


  onMapClick(event: { lat: number, lng: number }) {
    console.log('Clicked on map at', event);
  }

  onAddressFound(address: string) {
    console.log('Address found:', address);
  }
}
