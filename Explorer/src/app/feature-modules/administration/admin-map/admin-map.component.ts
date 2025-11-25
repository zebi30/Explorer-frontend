import { Component, OnInit, ViewChild } from '@angular/core';
import { MapComponent } from 'src/app/shared/map/map.component';
import { AdminMapItem } from '../model/admin-map-item.model';
import { AdminMapService } from '../admin-map.service';
import { AdminUpdateLocation } from '../model/admin-update-location.model';
import * as L from 'leaflet';

@Component({
    selector: 'app-admin-map',
    templateUrl: './admin-map.component.html',
    styleUrls: ['./admin-map.component.css']
})
export class AdminMapComponent implements OnInit {

    @ViewChild('mapRef') mapComponent!: MapComponent;

    mapCenter: [number, number] = [44.7866, 20.4489];
    mapZoom = 12;
    mapboxKey: string = 'pk.eyJ1IjoicGF2aWNldmljdGVhIiwiYSI6ImNtaWI2cm10ZTBwemMyanNhZTA4MjUwcmQifQ.SnsX0vctBk-oH4v3SEbxCw';

    markers: Map<number, L.Marker> = new Map();
    items: AdminMapItem[] = [];

    selectedItem: AdminMapItem | null = null;
    editingCoordinates: { lat: number; lng: number } | null = null;

    constructor(private adminMapService: AdminMapService) {}

    ngOnInit(): void {
        this.loadItems();
    }

    private loadItems() {
        this.adminMapService.getAll().subscribe(items => {
            this.items = items;
            this.displayMarkers();
        });
    }

    private displayMarkers() {
        if(!this.mapComponent?.map) return;

        this.items.forEach(item => {
            const lat = item.latitude ?? 0;
            const lng = item.longitude ?? 0;
            const marker = L.marker([lat, lng], { draggable: true })
                .addTo(this.mapComponent.map!)
                .bindPopup(`<b>${item.name}</b><br/>Lat: ${item.latitude}<br/>Lng: ${item.longitude}`)
                .on('dragstart', () => this.onMarkerDragStart(item))
                .on('dragend', (e: any) => this.onMarkerDragEnd(item, e));

            this.markers.set(item.id, marker);
        })
    }

    focusOnItem(item: AdminMapItem) {
        if (!this.mapComponent?.map) return;
        
        const lat = item.latitude ?? 0;
        const lng = item.longitude ?? 0;
        
        this.mapComponent.map.setView([lat, lng], 15);
        
        const marker = this.markers.get(item.id);
        if (marker) {
            marker.openPopup();
        }
        
        // Označi kao selektovan
        this.selectedItem = item;
    }

    private onMarkerDragStart(item: AdminMapItem) {
        this.selectedItem = item;
        this.editingCoordinates = {
            lat: item.latitude ?? 0,
            lng: item.longitude ?? 0
        };
    }

    private onMarkerDragEnd(item: AdminMapItem, event: any) {
        const { lat, lng } = event.targer.getLatLng();
        if(!this.selectedItem) return;

        this.editingCoordinates = { lat, lng };

        if (confirm(`Do you want to save new location for ${item.name}?`)) {
            this.SaveLocation(this.selectedItem.id, this.selectedItem.type, lat, lng);
        } else {
            event.target.setLatLng([item.latitude, item.longitude]);
        }
    }

    private SaveLocation(id: number, type: string, lat: number, lng: number) {
        const dto: AdminUpdateLocation = { latitude: lat, longitude: lng};
        this.adminMapService.updateLocation(type, id, dto).subscribe({
            next: updated => {
                const index = this.items.findIndex(i => i.id === updated.id);
                if (index >= 0) this.items[index] = updated;

                const marker = this.markers.get(updated.id);
                if (marker) marker.setLatLng([updated.latitude ?? 0, updated.longitude ?? 0]);
                alert('Location updated successfully');
            },
            error: () => {
                alert('Failed to save location. Reverting marker.');
                const marker = this.markers.get(id);
                if (marker) {
                const old = this.items.find(i => i.id === id);
                if (old) marker.setLatLng([old.latitude ?? 0, old.longitude ?? 0]);
                }
            }
        });
    }

    onMapClick(event: { lat: number; lng: number }) {
        const lat = event.lat;
        const lng = event.lng;

        // Kreiraj novi marker ako je potrebno
        if (!this.selectedItem) {
            const name = prompt('Enter name for new item:');
            if (!name) return;

            const newItem: AdminMapItem = {
                id: -1, // privremeni ID, backend će vratiti pravi
                name,
                type: 'monument',
                latitude: lat,
                longitude: lng
            };

            // Ovde možeš pozvati save API da dobiješ pravi ID i zamenis lokalno
            // this.adminMapService.create(newItem)...

            const marker = L.marker([lat, lng], { draggable: true })
                .addTo(this.mapComponent.map!)
                .bindPopup(`<b>${name}</b><br/>Lat: ${lat}<br/>Lng: ${lng}`)
                .on('dragstart', () => { this.selectedItem = newItem; this.editingCoordinates = { lat, lng }; })
                .on('dragend', (e: any) => { this.onMarkerDragEnd(newItem, e); });

            this.markers.set(newItem.id, marker);
            this.items.push(newItem);
        }
    }
}