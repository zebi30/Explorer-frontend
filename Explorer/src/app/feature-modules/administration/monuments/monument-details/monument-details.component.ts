import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Monument } from '../../model/monuments.model';
import { MonumentsService } from '../../monuments.service';
import { MapService } from '../../../../shared/map/map.service';
import * as L from 'leaflet';

@Component({
  selector: 'app-monument-details',
  templateUrl: './monument-details.component.html',
  styleUrls: ['./monument-details.component.css']
})
export class MonumentDetailsComponent implements OnInit, OnDestroy {

  monument: Monument | null = null;
  editing: boolean = false;
  private map: L.Map | null = null;
  private marker: L.Marker | null = null;
  currentAddress: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private monumentService: MonumentsService,
    private mapService: MapService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam ? +idParam : null;

    if (id !== null) {
      this.loadMonument(id);
    } else {
      console.error('No monument ID in route!');
    }
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.marker = null;
    }
  }

  loadMonument(id: number): void {
    this.monumentService.getMonument(id).subscribe({
      next: (data: Monument) => {
        this.monument = data;
        this.currentAddress = 'Loading...';

        setTimeout(() => {
          this.initMap();
          this.fetchAddress();
        }, 100);
      },
      error: (err) => {
        console.error('Error loading monument:', err);
      }
    });
  }

  initMap(): void {
    if (!this.monument) return;

    if (this.map) {
      this.map.remove();
      this.map = null;
      this.marker = null;
    }

    const lat = this.monument.locationLatitude;
    const lon = this.monument.locationLongitude;

    this.map = L.map('detail-map', {
      center: [lat, lon],
      zoom: 15,
      zoomControl: true,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);

    this.marker = L.marker([lat, lon]).addTo(this.map!);
  }

  fetchAddress() {
    if (!this.monument) return;

    const lat = this.monument.locationLatitude;
    const lon = this.monument.locationLongitude;

    this.mapService.reverseSearch(lat, lon).subscribe({
      next: (res: any) => {
        this.currentAddress = res.display_name || 'Address not found';
      },
      error: (err: any) => {
        console.error('Reverse geocode error', err);
        this.currentAddress = 'Address not found';
      }
    });
  }

  deleteMonument(): void {
    if (!this.monument) return;

    const confirmDelete = confirm(`Are you sure you want to delete the monument "${this.monument.name}"?`);
    if (!confirmDelete) return;

    this.monumentService.deleteMonument(this.monument.id || 0).subscribe({
      next: () => {
        alert('Monument deleted successfully.');
        this.router.navigate(['/monuments']);
      },
      error: (err) => {
        console.error('Error deleting monument:', err);
        alert('Failed to delete monument. Please try again.');
      }
    });
  }

  editMonument(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.marker = null;
    }

    this.editing = true;
  }

  onMonumentUpdated(updated: Monument) {
    this.monument = updated;
    this.editing = false;
    setTimeout(() => {
      this.initMap();
      this.fetchAddress();
    }, 50);
  }

  cancelEdit() {
    this.editing = false;
    setTimeout(() => {
      this.initMap();
      this.fetchAddress();
    }, 50);
  }

  goBack(): void {
    this.router.navigate(['/monuments']);
  }
}