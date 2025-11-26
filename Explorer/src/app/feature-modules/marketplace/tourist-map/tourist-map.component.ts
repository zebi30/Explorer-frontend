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
                this.addMarkers();
            },
            error: (err) => {
                console.error('Error loading map data', err);
            }
        });
    }

    addMarkers(): void {
        if (!this.mapComponent || !this.mapComponent.map) {
            return;
        }

        const map = this.mapComponent.map;

        // Add Monument Markers
        this.monuments.forEach(monument => {
            const marker = L.marker([monument.locationLatitude, monument.locationLongitude])
                .addTo(map)
                .bindPopup(`
          <div class="popup-content">
            <h3>${monument.name}</h3>
            <p>${monument.description || 'No description available.'}</p>
            <span class="badge monument">Monument</span>
          </div>
        `);
        });

        // Add Facility Markers
        this.facilities.forEach(facility => {
            const marker = L.marker([facility.latitude, facility.longitude])
                .addTo(map)
                .bindPopup(`
          <div class="popup-content">
            <h3>${facility.name}</h3>
            <p>${facility.comment || ''}</p>
            <span class="badge facility">Facility</span>
          </div>
        `);
        });
    }
}
