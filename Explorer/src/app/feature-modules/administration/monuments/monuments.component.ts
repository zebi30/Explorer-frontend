import { Component, OnInit, AfterViewInit } from '@angular/core';
import { Monument } from '../model/monuments.model';
import { MonumentsService } from '../monuments.service';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MapService } from '../../../shared/map/map.service';
import * as L from 'leaflet';

@Component({
  selector: 'app-monuments',
  templateUrl: './monuments.component.html',
  styleUrls: ['./monuments.component.css']
})
export class MonumentsComponent implements OnInit, AfterViewInit {

  monuments: Monument[] = [];
  selectedMonument: Monument | null = null;
  editingMonument: Monument | null = null;
  addingMode: boolean = false;
  mapMode: boolean = false;
  addForm!: FormGroup;
  private map: L.Map | null = null;
  private pickerMap: L.Map | null = null;
  private marker: L.Marker | null = null;
  private pickerMarker: L.Marker | null = null;
  currentAddress: string = '';

  constructor(
    private monumentService: MonumentsService,
    private mapService: MapService,
    private router: Router,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.loadMonuments();
    this.addForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      yearOfOrigin: ['', this.validateYear],
      locationLatitude: ['', Validators.required],
      locationLongitude: ['', Validators.required]
    });
  }

  validateYear(control: AbstractControl) {
    const year = Number(control.value);
    if (!year) return null;
    const current = new Date().getFullYear();
    return year > current ? { futureYear: true } : null;
  }

  ngAfterViewInit(): void {
    const DefaultIcon = L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.6.0/dist/images/marker-icon.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowUrl: 'https://unpkg.com/leaflet@1.6.0/dist/images/marker-shadow.png',
      shadowSize: [41, 41]
    });
    L.Marker.prototype.options.icon = DefaultIcon;
  }

  initMap(): void {
    if (this.map) return;

    this.map = L.map('map', {
      center: [44.7866, 20.4489],
      zoom: 12
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(this.map);
    this.registerMapClick();
  }

  loadMonuments(): void {
    this.monumentService.getMonuments().subscribe({
      next: (data) => {
        this.monuments = data.results;
      },
      error: (err) => console.error('Error loading monuments:', err)
    });
  }

  deleteMonument(id: number): void {
    if(confirm('Are you sure you want to delete this monument?')) {
      this.monumentService.deleteMonument(id).subscribe(() => this.loadMonuments());
    }
  }

  onEditClicked(monument: Monument): void {
    if (this.selectedMonument || this.mapMode) {
      this.closeMap();
      this.mapMode = false;
    }
    this.editingMonument = { ...monument };
  }

  onMonumentUpdated(updated: Monument) {
    const index = this.monuments.findIndex(m => m.id === updated.id);
    if (index >= 0) {
      this.monuments[index] = updated;
    }
    this.editingMonument = null;
  }

  get activeMonuments(): Monument[] {
    return this.monuments.filter(m => m.status === 'active');
  }

  get inactiveMonuments(): Monument[] {
    return this.monuments.filter(m => m.status !== 'active');
  }

  onAddClicked(): void {
    this.addingMode = true;
  }

  cancelAdd(): void {
    if (confirm("Are you sure you want to cancel adding a monument?")) {
      this.addingMode = false;
      this.addForm.reset();
      this.currentAddress = '';
    }
  }

  saveMonument(): void {
    if (this.addForm.invalid) return;

    const payload = {
      ...this.addForm.value,
      status: 'active'
    };

    this.monumentService.addMonument(payload).subscribe({
      next: () => {
        this.snackBar.open('Monument successfully added', 'OK', { duration: 2000 });
        this.addingMode = false;
        this.mapMode = false;
        this.addForm.reset();
        this.currentAddress = '';
        this.loadMonuments();
      }
    });
  }

  onMonumentClick(monument: Monument): void {
    this.router.navigate(['/monuments', monument.id]);
  }

  onCoordinatesClick(monument: Monument): void {
    this.selectedMonument = monument;
    this.currentAddress = 'Loading...';

    setTimeout(() => {
      this.initMap();
      this.showOnMap(monument);

      this.mapService.reverseSearch(monument.locationLatitude, monument.locationLongitude)
        .subscribe((res: any) => {
          this.currentAddress = res.display_name || 'Address not found';
        }, (err: any) => {
          console.error('Reverse geocode error', err);
          this.currentAddress = 'Address not found';
        });
    }, 50);
  }

  showOnMap(monument: Monument): void {
    if (!this.map) this.initMap();

    const lat = monument.locationLatitude;
    const lng = monument.locationLongitude;

    if (this.marker) this.marker.remove();

    this.marker = L.marker([lat, lng]).addTo(this.map!);

    this.map!.flyTo([lat, lng], 15, { duration: 1.0 });
  }

  closeMap(): void {
    this.selectedMonument = null;
    this.currentAddress = '';
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  findOnMap() {
    this.mapMode = true;
    setTimeout(() => this.initMapPicker(), 10);
  }

  cancelMapMode() {
    this.mapMode = false;
    if (this.pickerMap) {
      this.pickerMap.remove();
      this.pickerMap = null;
      this.currentAddress = '';
    }
  }

  initMapPicker() {
    if (this.pickerMap) return;

    this.pickerMap = L.map('map-picker', {
      center: [44.7866, 20.4489],
      zoom: 12
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(this.pickerMap);

    this.pickerMap.on('click', (e: any) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;

      this.addForm.patchValue({
        locationLatitude: lat,
        locationLongitude: lng
      });

      if (this.pickerMarker) this.pickerMarker.remove();

      this.pickerMarker = L.marker([lat, lng]).addTo(this.pickerMap!);

      this.mapService.reverseSearch(lat, lng)
        .subscribe((res: any) => {
          this.currentAddress = res.display_name || 'Address not found';
        }, (err: any) => {
          console.error('Reverse geocode error', err);
          this.currentAddress = 'Address not found';
        });
    });
  }

  registerMapClick(): void {
    if (!this.map) return;

    this.map.on('click', (e: any) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;

      if (this.marker) this.marker.remove();

      this.marker = L.marker([lat, lng]).addTo(this.map!);

      if (this.selectedMonument) {
        this.selectedMonument.locationLatitude = lat;
        this.selectedMonument.locationLongitude = lng;
      }

      this.mapService.reverseSearch(lat, lng).subscribe(res => {
        this.currentAddress = res.display_name || 'Address not found';
      }, err => {
        console.error('Reverse geocode error', err);
        this.currentAddress = 'Address not found';
      });
    });
  }

  searchAddress(address: string, city?: string): void {
    if (!this.map) this.initMap();

    const query = city ? `${address}, ${city}` : address;
    this.mapService.search(query).subscribe({
      next: (result) => {
        if (!result || result.length === 0) return;
        const lat = parseFloat(result[0].lat);
        const lng = parseFloat(result[0].lon);

        if (this.marker) this.marker.remove();

        this.marker = L.marker([lat, lng], {
          icon: L.icon({
            iconUrl: 'https://cdn.mapmarker.io/api/v1/pin?size=50&background=%23FF0000',
            iconSize: [40, 40],
            iconAnchor: [20, 40]
          })
        })
        .addTo(this.map!)
        .bindPopup(query)
        .openPopup();

        this.map!.setView([lat, lng], 15);
        this.currentAddress = query;
      },
      error: () => console.error('Geocoding error')
    });
  }

  onShowMapClicked(): void {
    this.router.navigate(['/monuments-map']);
  }
}