import { Component, OnInit, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { MapComponent } from 'src/app/shared/map/map.component';
import { MonumentsService } from 'src/app/feature-modules/administration/monuments.service';
import { FacilityService } from 'src/app/feature-modules/administration/facility.service';
import { Monument } from 'src/app/feature-modules/administration/model/monuments.model';
import { Facility } from 'src/app/feature-modules/administration/model/facility.model';
import * as L from 'leaflet';
import { debounceTime, distinctUntilChanged, forkJoin, Subject, Subscription } from 'rxjs';
import { PublicEntityDto, PublicEntityService, EntityType } from './public-entity-service';
import { KeyPoint } from '../../tour-authoring/authoring/model/key-point.model';

@Component({
    selector: 'xp-tourist-map',
    templateUrl: './tourist-map.component.html',
    styleUrls: ['./tourist-map.component.css']
})
export class TouristMapComponent implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild('mapRef') mapComponent!: MapComponent;

    query = '';
    entityType: EntityType = '';
    facilityType: number | '' = '';

    monuments: Monument[] = [];
    publicFacilities: Facility[] = [];
    publicKeyPoints: KeyPoint[] = [];

    private markers: L.Marker[] = [];
    private query$ = new Subject<string>();
    private subs = new Subscription();

    // Default center (Novi Sad)
    mapCenter: [number, number] = [45.2671, 19.8335];
    mapZoom = 13;

    constructor(
        private monumentsService: MonumentsService,
        private publicEntityService: PublicEntityService
    ) { }

    private monumentIcon = this.createIcon('red');
    private facilityIcon = this.createIcon('blue');
    private keyPointIcon = this.createIcon('orange');

    private createIcon(color: 'red' | 'blue' | 'orange' | 'green') {
        return L.icon({
            iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
    }

    ngOnInit(): void {
        this.subs.add(
            this.query$
                .pipe(debounceTime(300), distinctUntilChanged())
                .subscribe(() => this.reloadPublic())
        );

        this.loadMonuments();
    }

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.mapComponent?.map?.invalidateSize();
            this.reloadPublic();

            const map = this.mapComponent?.map;
            if (map) {
                map.on('moveend zoomend', this.onMapMovedOrZoomed);
            }
        });
    }

    ngOnDestroy(): void {
        this.subs.unsubscribe();
        const map = this.mapComponent?.map;
        if (map) {
        map.off('moveend zoomend', this.onMapMovedOrZoomed);
        }
    }

    private onMapMovedOrZoomed = (): void => {
        this.reloadPublic();
    };

    private loadMonuments(): void {
        this.monumentsService.getAllMonuments().subscribe({
        next: (result) => {
            this.monuments = result.results ?? [];
            this.redrawMarkers();
        },
        error: (err) => console.error('Error loading monuments', err)
        });
    }

    private reloadPublic(): void {
        if (!this.mapComponent?.map) return;

        const bounds = this.mapComponent.map.getBounds();
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();

        this.publicEntityService.search({
        minLon: sw.lng,
        minLat: sw.lat,
        maxLon: ne.lng,
        maxLat: ne.lat,
        query: this.query || undefined,
        entityType: this.entityType || undefined,
        facilityType: this.facilityType === '' ? undefined : this.facilityType
        }).subscribe({
        next: (res: PublicEntityDto) => {
            this.publicFacilities = res.facilities ?? [];
            this.publicKeyPoints = res.keyPoints ?? [];
            this.redrawMarkers();
        },
        error: (err) => {
            console.error('Error loading public entities', err);
            // fallback: clear public lists and still redraw markers (so monuments appear)
            this.publicFacilities = [];
            this.publicKeyPoints = [];
            this.redrawMarkers();
        }
        });
    }

    private clearMarkers(): void {
        this.markers.forEach(m => m.remove());
        this.markers = [];
    }

    private redrawMarkers(): void {
        if (!this.mapComponent?.map) return;
        const map = this.mapComponent.map;

        this.clearMarkers();

        const showFacilities = this.entityType === '' || this.entityType === 'Facility';
    
        if (showFacilities) {
        this.publicFacilities.forEach(facility => {
            const marker = L.marker([facility.latitude, facility.longitude], { icon: this.facilityIcon })
            .addTo(map)
            .bindPopup(`
                <div class="popup-content">
                <h3>${facility.name}</h3>
                <p>${(facility as any).comment || ''}</p>
                <span class="badge facility">Facility</span>
                </div>
            `);
            this.markers.push(marker);
        });
        }

        const showKeyPoints = this.entityType === '' || this.entityType === 'KeyPoint';

        if (showKeyPoints) {
        this.publicKeyPoints.forEach(kp => {
            // prilagodi nazive polja ako su kod tebe drugaciji:
            // KP u tvom modelu cesto ima Latitude/Longitude ili LocationLatitude/LocationLongitude
            const lat = (kp as any).latitude ?? (kp as any).locationLatitude;
            const lon = (kp as any).longitude ?? (kp as any).locationLongitude;

            if (lat == null || lon == null) return;

            const marker = L.marker([lat, lon], { icon: this.keyPointIcon })
            .addTo(map)
            .bindPopup(`
                <div class="popup-content">
                <h3>${(kp as any).name}</h3>
                <p>${(kp as any).description || ''}</p>
                <span class="badge keypoint">Key Point</span>
                </div>
            `);
            this.markers.push(marker);
        });
        }

        // 1) Monuments (uvek)
        this.monuments.forEach(monument => {
        const marker = L.marker([monument.locationLatitude, monument.locationLongitude], { icon: this.monumentIcon })
            .addTo(map)
            .bindPopup(`
            <div class="popup-content">
                <h3>${monument.name}</h3>
                <p>${monument.description || 'No description available.'}</p>
                <span class="badge monument">Monument</span>
            </div>
            `);

        this.markers.push(marker);
        });
    }

    onQueryChange(e: Event): void {
        this.query = (e.target as HTMLInputElement).value;
        this.query$.next(this.query);
    }

    onEntityTypeChange(e: Event): void {
        this.entityType = (e.target as HTMLSelectElement).value as EntityType;

        if (this.entityType !== 'Facility') {
            this.facilityType = '';
        }

        this.reloadPublic();
    }

    onFacilityTypeChange(e: Event): void {
        const value = (e.target as HTMLSelectElement).value;
        this.facilityType = value === '' ? '' : Number(value);
        this.reloadPublic();
    }
}
