import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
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
export class AdminMapComponent implements OnInit, AfterViewInit {

    @ViewChild('mapRef') mapComponent!: MapComponent;

    mapCenter: [number, number] = [44.7866, 20.4489];
    mapZoom = 12;
    mapboxKey: string = 'pk.eyJ1IjoicGF2aWNldmljdGVhIiwiYSI6ImNtaWI2cm10ZTBwemMyanNhZTA4MjUwcmQifQ.SnsX0vctBk-oH4v3SEbxCw';

    markers: Map<string, L.Marker> = new Map();
    items: AdminMapItem[] = [];
    filteredItems: AdminMapItem[] = [];

    selectedItem: AdminMapItem | null = null;
    editingCoordinates: { lat: number; lng: number } | null = null;
    pendingChanges: boolean = false;

    filterType: 'all' | 'monument' | 'facility' = 'all';

    addingMode: boolean = false;
    tempMarker: L.Marker | null = null;
    addItemType: 'monument' | 'facility' = 'monument';
    addForm!: FormGroup;
    mapItemsOpen: boolean = true;
    addPanelOpen: boolean = false;
    private isDraggingMarker = false;

    successMessage: string | null = null;
    errorMessage: string | null = null;

    constructor(private adminMapService: AdminMapService, private fb: FormBuilder) {}

    ngOnInit(): void {
        this.loadItems();
        this.initAddForm();
    }

    ngAfterViewInit(): void {
        if(this.mapComponent?.map) {
            this.mapComponent.map.on('dblclick', (event: any) => this.onMapDoubleClick(event));
        }
    }

    toggleMapItemsPanel() {
        this.mapItemsOpen = !this.mapItemsOpen;
        if(this.mapItemsOpen){
            this.addPanelOpen = false;
        }
    }

    toggleAddPanel(){
        this.addPanelOpen = !this.addPanelOpen;
        if(this.addPanelOpen){
            this.mapItemsOpen = false;
        }
    }

    private initAddForm(withCoordinates: boolean = true) {
        const lat = withCoordinates ? this.editingCoordinates?.lat ?? 0 : 0;
        const lng = withCoordinates ? this.editingCoordinates?.lng ?? 0 : 0;

        if(this.addItemType === 'monument') {
            this.addForm = this.fb.group ({
                name: ['', Validators.required],
                description: [''],
                yearOfOrigin: [''],
                locationLatitude: [lat, Validators.required],
                locationLongitude: [lng, Validators.required]
            });
        } else {
            this.addForm = this.fb.group({
                name: ['', [Validators.required, Validators.maxLength(30)]],
                comment: [''],
                type: [0, Validators.required],
                latitude: [lat, Validators.required],
                longitude: [lng, Validators.required]
            });
        }
    }

    private loadItems() {
        this.adminMapService.getAll().subscribe(items => {
            this.items = items;
            this.applyFilter();
            this.clearMarkers();
            this.displayMarkers();
        });
    }

    private applyFilter() {
        if (this.filterType === 'all') {
            this.filteredItems = [...this.items];
        } else if (this.filterType === 'monument') {
            this.filteredItems = this.items.filter(i => i.type === 'monument');
        } else if (this.filterType === 'facility'){
            this.filteredItems = this.items.filter(i => i.type !== 'monument');
        }
    }

    onFilterChange() {
        this.applyFilter();
        this.clearMarkers();
        this.displayMarkers();
    }

    private clearMarkers() {
        this.markers.forEach(marker => marker.remove());
        this.markers.clear();
    }

    private displayMarkers() {
        if(!this.mapComponent?.map) return;

        const monumentIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        const facilityIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        this.items.forEach(item => {
            const lat = item.latitude ?? 0;
            const lng = item.longitude ?? 0;
            
            const marker = L.marker([lat, lng], { draggable: true, icon: item.type === 'monument' ? monumentIcon : facilityIcon })
                .addTo(this.mapComponent.map!)
                .bindPopup(this.createPopupContent(item))
                .on('dragstart', () => this.onMarkerDragStart(item))
                .on('drag', (e: any) => this.onMarkerDrag(e))
                .on('dragend', (e: any) => this.onMarkerDragEnd(item, e))
                .on('click', (e: any) => {
                    if (!this.isDraggingMarker) {
                        this.focusOnItem(item);
                    }
                });

            this.markers.set(item.id, marker);
        });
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
        this.selectedItem = item;
    }

    private createPopupContent(item: AdminMapItem): string {
        return `
            <div style="min-width: 200px;">
                <h4 style="margin: 0 0 10px 0;">${item.name}</h4>
                <p style="margin: 5px 0;"><strong>Type:</strong> ${item.type}</p>
                <p style="margin: 5px 0;"><strong>Latitude:</strong> ${item.latitude?.toFixed(6) ?? 'N/A'}</p>
                <p style="margin: 5px 0;"><strong>Longitude:</strong> ${item.longitude?.toFixed(6) ?? 'N/A'}</p>
                <p style="margin: 10px 0 5px 0; font-size: 11px; color: #666;">
                    Drag marker to change location
                </p>
            </div>
        `;
    }

    private onMarkerDragStart(item: AdminMapItem) {
        this.isDraggingMarker = true;
        this.selectedItem = item;
        this.editingCoordinates = {
            lat: item.latitude ?? 0,
            lng: item.longitude ?? 0
        };
        this.pendingChanges = false;
        this.clearMessages();
    }

    private onMarkerDrag(event: any) {
        const { lat, lng } = event.target.getLatLng();
        this.editingCoordinates = { lat, lng };
    }

    private onMarkerDragEnd(item: AdminMapItem, event: any) {
        this.isDraggingMarker = false;
        const { lat, lng } = event.target.getLatLng();
        if(!this.selectedItem) return;

        this.editingCoordinates = { lat, lng };
        this.pendingChanges = true;
        this.updateItemCoordinatesLocally(item.id, lat, lng);
    }

    saveLocation() {
        if (!this.selectedItem || !this.editingCoordinates || !this.pendingChanges) {
            this.showError('No changes to save');
            return;
        }
        const { lat, lng } = this.editingCoordinates;
        const dto: AdminUpdateLocation = { latitude: lat, longitude: lng };

        this.adminMapService.updateLocation( this.selectedItem.type, this.selectedItem.id, dto )
          .subscribe({
            next: updated => {
                const index = this.items.findIndex(i => i.id === updated.id);
                if (index >= 0) this.items[index] = updated;

                const marker = this.markers.get(updated.id);
                if (marker) {
                    marker.setLatLng([updated.latitude ?? 0, updated.longitude ?? 0]);
                    marker.setPopupContent(this.createPopupContent(updated));
                }

                this.showSuccess(`Location for "${updated.name}" updated successfully`);
                this.pendingChanges = false;
                this.selectedItem = null;
                this.editingCoordinates = null;
            },
            error: err => {
                this.showError('Failed to save location. Marker reverted to original position.');
                const marker = this.markers.get(this.selectedItem!.id);
                const old = this.items.find(i => i.id === this.selectedItem!.id);
                if (marker && old) {
                    marker.setLatLng([old.latitude ?? 0, old.longitude ?? 0]);
                }
                this.pendingChanges = false;
            }
        });
    }

    cancelChanges() {
        if (!this.selectedItem || !this.pendingChanges) return;

        const marker = this.markers.get(this.selectedItem.id);
        const old = this.items.find(i => i.id === this.selectedItem!.id);
        if (marker && old) {
            marker.setLatLng([old.latitude ?? 0, old.longitude ?? 0]);
        }
        
        this.pendingChanges = false;
        this.selectedItem = null;
        this.editingCoordinates = null;
        this.showSuccess('Changes cancelled');
    }

    private updateItemCoordinatesLocally(id: string, lat: number, lng: number) {
        const index = this.items.findIndex(i => i.id === id);
        if (index >= 0) {
            this.items[index] = { ...this.items[index], latitude: lat, longitude: lng };
        }
    }

    onMapClick(event: { lat: number; lng: number }) {
        if(this.isDraggingMarker) return;

        const nearest = this.findNearestMarker(event.lat, event.lng);
        if(nearest) {
            this.focusOnItem(nearest);
        }
    }

    onMapDoubleClick(event: any) {
        if(this.addingMode) return;

        const lat = event.latlng.lat;
        const lng = event.latlng.lng;

        this.addingMode = true;
        this.addItemType = 'monument';
        this.editingCoordinates = { lat, lng };
        this.initAddForm();
        this.addPanelOpen = true;
        this.mapItemsOpen = false;

        if (this.tempMarker) {
            this.tempMarker.remove();
        }
        this.tempMarker = L.marker([lat, lng], { draggable: true })
            .addTo(this.mapComponent.map!)
            .on('drag', (e: any) => {
                const pos = e.target.getLatLng();
                this.editingCoordinates = { lat: pos.lat, lng: pos.lng };
                
                if (this.addItemType === 'monument') {
                    this.addForm.patchValue({
                        locationLatitude: pos.lat,
                        locationLongitude: pos.lng
                    });
                } else {
                    this.addForm.patchValue({
                        latitude: pos.lat,
                        longitude: pos.lng
                    });
                }
            });
    }

    private findNearestMarker(lat: number, lng: number): AdminMapItem | null {
        let nearest: AdminMapItem | null = null;
        let minDistance = Infinity;

        this.items.forEach(item => {
            const d = Math.pow((item.latitude ?? 0) - lat, 2) + Math.pow((item.longitude ?? 0) - lng, 2);
            if(d < minDistance && d < 0.0005) {
                minDistance = d;
                nearest = item;
            }
        });

        return nearest;
    }

    onAddItemTypeChange() {
        this.initAddForm();
    }

    saveNewItem() {
        if (this.addForm.invalid) return;
        
        const payload: any = this.addItemType === 'monument' ? {
            Name: this.addForm.value.name,
            Description: this.addForm.value.description,
            YearOfOrigin: this.addForm.value.yearOfOrigin,
            LocationLatitude: this.addForm.value.locationLatitude,
            LocationLongitude: this.addForm.value.locationLongitude,
            Status: 'active'
        } : {
            Name: this.addForm.value.name,
            Comment: this.addForm.value.comment,
            Type: this.addForm.value.type,
            Latitude: this.addForm.value.latitude,
            Longitude: this.addForm.value.longitude
        };

        const obs = this.addItemType === 'monument' ?
            this.adminMapService.addMonument(payload) :
            this.adminMapService.addFacility(payload);

        obs.subscribe({
            next: (added) => {
                this.showSuccess(`${this.addItemType.charAt(0).toUpperCase() + this.addItemType.slice(1)} added successfully`);
                this.cancelAddMode();
                this.loadItems();
            },
            error: (err) => {
                console.error('Error adding new item:', err);
                this.showError('Failed to add new item');
            }
        });
    }

    cancelAddMode() {
        this.addingMode = false;
        this.editingCoordinates = null;
        this.addForm.reset();
        if (this.tempMarker) {
            this.tempMarker.remove();
            this.tempMarker = null;
        }
    }

    private showSuccess(message: string) {
        this.successMessage = message;
        this.errorMessage = null;
        setTimeout(() => this.successMessage = null, 5000);
    }

    private showError(message: string) {
        this.errorMessage = message;
        this.successMessage = null;
        setTimeout(() => this.errorMessage = null, 5000);
    }

    private clearMessages() {
        this.successMessage = null;
        this.errorMessage = null;
    }
}