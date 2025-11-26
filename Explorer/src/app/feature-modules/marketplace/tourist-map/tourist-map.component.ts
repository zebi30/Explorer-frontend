import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MapComponent } from 'src/app/shared/map/map.component';
import { MonumentsService } from 'src/app/feature-modules/administration/monuments.service';
import { FacilityService } from 'src/app/feature-modules/administration/facility.service';
import { Monument } from 'src/app/feature-modules/administration/model/monuments.model';
import { Facility } from 'src/app/feature-modules/administration/model/facility.model';
import * as L from 'leaflet';
import { forkJoin } from 'rxjs';

@Component({
    selector: 'xp-tourist-map',
    templateUrl: './tourist-map.component.html',
    styleUrls: ['./tourist-map.component.css']
})
export class TouristMapComponent implements OnInit, AfterViewInit {
    @ViewChild('mapRef') mapComponent!: MapComponent;

    monuments: Monument[] = [];
    facilities: Facility[] = [];

    // Default center (Novi Sad)
    mapCenter: [number, number] = [45.2671, 19.8335];
    mapZoom = 13;

    constructor(
        private monumentsService: MonumentsService,
        private facilityService: FacilityService
    ) { }

    ngOnInit(): void {
        this.loadData();
    }

    ngAfterViewInit(): void {
        // If data loaded before view init, display it now
        if (this.monuments.length > 0 || this.facilities.length > 0) {
            this.addMarkers();
        }
    }

    loadData(): void {
        forkJoin({
            monuments: this.monumentsService.getAllMonuments(),
            facilities: this.facilityService.getAllFacilities()
        }).subscribe({
            next: (result) => {
                this.monuments = result.monuments.results;
                this.facilities = result.facilities.results;

                console.log(`✅ Loaded ${this.monuments.length} monuments`);
                console.log(`✅ Loaded ${this.facilities.length} facilities`);
                console.log('Monuments:', this.monuments);
                console.log('Facilities:', this.facilities);

                this.addMarkers();
            },
            error: (err) => {
                console.error('Error loading map data', err);
            }
        });
    }

    addMarkers(): void {
        if (!this.mapComponent || !this.mapComponent.map) {
            console.warn('Map component not ready yet');
            return;
        }

        const map = this.mapComponent.map;

        // Custom icon for monuments (red)
        const monumentIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        // Custom icon for facilities (blue)
        const facilityIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        // Add Monument Markers
        console.log(`Adding ${this.monuments.length} monument markers to map...`);
        this.monuments.forEach((monument, index) => {
            const marker = L.marker([monument.locationLatitude, monument.locationLongitude], { icon: monumentIcon })
                .addTo(map)
                .bindPopup(`
          <div class="popup-content">
            <h3>${monument.name}</h3>
            <p>${monument.description || 'No description available.'}</p>
            <span class="badge monument">Monument</span>
          </div>
        `);
            console.log(`  Monument ${index + 1}: ${monument.name} at [${monument.locationLatitude}, ${monument.locationLongitude}]`);
        });

        // Add Facility Markers
        console.log(`Adding ${this.facilities.length} facility markers to map...`);
        this.facilities.forEach((facility, index) => {
            const marker = L.marker([facility.latitude, facility.longitude], { icon: facilityIcon })
                .addTo(map)
                .bindPopup(`
          <div class="popup-content">
            <h3>${facility.name}</h3>
            <p>${facility.comment || ''}</p>
            <span class="badge facility">Facility</span>
          </div>
        `);
            console.log(`  Facility ${index + 1}: ${facility.name} at [${facility.latitude}, ${facility.longitude}]`);
        });

        console.log(`✅ Total markers added: ${this.monuments.length + this.facilities.length}`);
    }
}
