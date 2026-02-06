import { Component, AfterViewInit, Input, Output, EventEmitter, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { MapService } from './map.service';
import * as L from 'leaflet';
import 'leaflet-routing-machine';
import { TravelType } from '../../feature-modules/tour-authoring/authoring/model/tour.model';

@Component({
  selector: 'app-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.css'],
})
export class MapComponent implements AfterViewInit, OnDestroy {
  public map: L.Map | undefined;
  private routeControl: any;
  private positionMarker: L.Marker | undefined;
  private temporaryMarker: L.Marker | undefined; // Privremeni marker za key point

  private markers: L.Marker[] = [];
  private routePolyline: L.Polyline | undefined;
  private resizeObserver: ResizeObserver | undefined;
  private windowResizeHandler: (() => void) | undefined;
  private invalidateTimeouts: number[] = [];

  @Input() center: L.LatLngExpression = [45.2396, 19.8227];
  @Input() zoom: number = 13;
  @Input() singleMarkerMode: boolean = false;
  @Input() routeStart?: [number, number];
  @Input() routeEnd?: [number, number];
  @Input() mapboxKey: string = '';

  @Output() mapClick = new EventEmitter<{ lat: number; lng: number }>();
  @Output() addressFound = new EventEmitter<string>();
  @Output() searchResults = new EventEmitter<any[]>();
  @Output() tourDistanceChanged = new EventEmitter<number>();
  @Output() tourDurationsCalculated = new EventEmitter<{ travelType:TravelType, minutes: number }[]>();
  @Output() mapReady = new EventEmitter<L.Map>();

  @ViewChild('mapEl', { static: false }) mapEl?: ElementRef<HTMLDivElement>;

  constructor(private mapService: MapService) {}

  ngAfterViewInit(): void {
    const DefaultIcon = L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.6.0/dist/images/marker-icon.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    });

    L.Marker.prototype.options.icon = DefaultIcon;

    this.initMap();

    // Leaflet often initializes before the container has its final size in SPA layouts.
    // Scheduling invalidateSize fixes the "blank map until F5" issue.
    this.scheduleInvalidateSize();
    this.observeContainerSize();
  }

  ngOnDestroy(): void {
    // Remove listeners and map instance to avoid Leaflet re-init errors on remount.
    // Also clear observers/timeouts so they don't fire after navigation.
    this.invalidateTimeouts.forEach(id => clearTimeout(id));
    this.invalidateTimeouts = [];
    if (this.windowResizeHandler) {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = undefined;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = undefined;
    }

    if (this.map) {
      this.map.off();
      this.map.remove();
      this.map = undefined;
    }
    this.routeControl = undefined;
    this.positionMarker = undefined;
    this.routePolyline = undefined;
    this.markers = [];
  }

  private initMap(): void {
    if (this.map) return; // Prevent double init during re-renders.
    if (!this.mapEl?.nativeElement) return;

    this.map = L.map(this.mapEl.nativeElement, {
      center: this.center,
      zoom: this.zoom,
    });

    const tiles = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 18,
        minZoom: 3,
        attribution:
          '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    );
    tiles.addTo(this.map);
    this.registerOnClick();
    this.map.whenReady(() => this.mapReady.emit(this.map!));

    if (this.routeStart && this.routeEnd && this.mapboxKey) {
      this.setRoute(this.routeStart, this.routeEnd);
    }
  }

  private scheduleInvalidateSize(): void {
    if (!this.map) return;

    // 1) After Leaflet finishes its own initialization.
    this.map.whenReady(() => this.map?.invalidateSize());

    // 2) After Angular/Material completes layout; multiple ticks are often needed.
    const invalidate = () => this.map?.invalidateSize();
    requestAnimationFrame(invalidate);
    this.invalidateTimeouts.push(window.setTimeout(invalidate, 0));
    this.invalidateTimeouts.push(window.setTimeout(invalidate, 100));
    this.invalidateTimeouts.push(window.setTimeout(invalidate, 200));
    this.invalidateTimeouts.push(window.setTimeout(invalidate, 300));
  }

  private observeContainerSize(): void {
    if (!this.map) return;

    // If the map container changes size (e.g., route change, flex reflow), reflow Leaflet.
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
      this.resizeObserver.observe(this.map.getContainer());
    }

    // Also handle window resizes; keep a reference so we can remove it on destroy.
    this.windowResizeHandler = () => this.map?.invalidateSize();
    window.addEventListener('resize', this.windowResizeHandler);
  }

  registerOnClick(): void {
    if (!this.map) return;
    this.map.on('click', (e: any) => {
      const coord = e.latlng;
      const lat = coord.lat;
      const lng = coord.lng;
      this.mapClick.emit({ lat, lng });

      this.mapService.reverseSearch(lat, lng).subscribe((result) => {
        if (result?.display_name) {
          this.addressFound.emit(result.display_name);
        }
      });
      
      if (this.singleMarkerMode) {
        if (this.positionMarker) {
          this.positionMarker.removeFrom(this.map!);
        }
        this.positionMarker = new L.Marker([lat, lng]).addTo(this.map!);
      } 
    });
  }

  search(query: string): void {
    if (!this.map) return;

    this.mapService.search(query).subscribe({
      next: (result) => {
        if (result.length === 0) {
        this.searchResults.emit([]);
        return;
        }

        this.searchResults.emit(result);

        const lat = parseFloat(result[0].lat);
        const lon = parseFloat(result[0].lon);

        const marker = L.marker([lat, lon]).addTo(this.map!);

        this.map!.setView([lat, lon], 17);
      },
      error: () => {
        this.searchResults.emit([]);
      },
    });
  }

  setRoute(start: [number, number], end: [number, number]): void {
    if (!this.map) return;
    if (!this.mapboxKey) {
      return;
    }

    if (this.routeControl) {
      this.map.removeControl(this.routeControl);
    }

    this.routeControl = L.Routing.control({
      waypoints: [L.latLng(start[0], start[1]), L.latLng(end[0], end[1])],
      router: L.Routing.mapbox(this.mapboxKey, {
        profile: 'mapbox/walking',
      }),
      addWaypoints: false,
      draggableWaypoints: false,
      show: false,
    } as any).addTo(this.map);

    this.routeControl.on('routesfound', (e: any) => {
      const route = e.routes[0].summary;
      const km = (route.totalDistance / 1000).toFixed(2);
      const min = Math.round(route.totalTime / 60);
    });
  }
 setWaypoints(waypoints: any[]): void {
    if (!this.map) {
      console.warn('Map not initialized yet');
      return;
    }

    // Safely remove existing markers
    this.markers.forEach(marker => {
      try {
        if (this.map) {
          marker.removeFrom(this.map);
        }
      } catch (e) {
        console.error('Error removing marker:', e);
      }
    });
    this.markers = [];

    // Safely remove existing polyline
    if (this.routePolyline) {
      try {
        if (this.map) {
          this.routePolyline.removeFrom(this.map);
        }
      } catch (e) {
        console.error('Error removing polyline:', e);
      }
      this.routePolyline = undefined;
    }

    // Safely remove existing route control
    if (this.routeControl) {
      try {
        if (this.map) {
          this.map.removeControl(this.routeControl);
        }
      } catch (e) {
        console.error('Error removing route control:', e);
      }
      this.routeControl = undefined;
    }

    if (waypoints.length < 2) {
      this.tourDistanceChanged.emit(0);
      waypoints.forEach(wp => {
        const latLng = L.latLng(wp.latitude, wp.longitude);
        const marker = L.marker(latLng).addTo(this.map!);
        marker.bindPopup(`<b>${wp.name}</b><br>${wp.description}`);
        this.markers.push(marker);
      });
      return;
    }

    const latLngs: L.LatLng[] = [];
    waypoints.forEach(wp => {
        const latLng = L.latLng(wp.latitude, wp.longitude);
        latLngs.push(latLng);
        const marker = L.marker(latLng).addTo(this.map!);
        marker.bindPopup(`<b>${wp.name}</b><br>${wp.description}`);
        this.markers.push(marker);
    });

    let router;
    if (this.mapboxKey) {
      router = L.Routing.mapbox(this.mapboxKey, { profile: 'mapbox/driving' });
    } else {
      router = (L.Routing as any).osrmv1({
        serviceUrl: 'https://routing.openstreetmap.de/routed-car/route/v1',
        profile: 'driving',
        timeout: 30000 
      });
    }

    this.routeControl = L.Routing.control({
      waypoints: latLngs,
      router: router,
      lineOptions: { 
        styles: [{ color: 'blue', opacity: 0.6, weight: 4 }], 
        extendToWaypoints: false,
        missingRouteTolerance: 0  
      },
      fitSelectedRoutes: true,
      show: false, 
      addWaypoints: false,
      routeWhileDragging: false,
      createMarker: function() { return null; }
    } as any).addTo(this.map);

    this.routeControl.on('routesfound', (e: any) => {
      const routes = e.routes;
      const summary = routes[0].summary;
      const distanceKm = summary.totalDistance / 1000;
   
      this.tourDistanceChanged.emit(distanceKm);

      try { this.calculateDurations(); } catch (_) {}
    });

    this.routeControl.on('routingerror', (e: any) => {
        console.warn('OSRM routing failed, switching to straight line.', e);
  
        this.routePolyline = L.polyline(latLngs, { color: 'red', weight: 3 }).addTo(this.map!);
        this.map!.fitBounds(this.routePolyline.getBounds());

        let totalDist = 0;
        for (let i = 0; i < latLngs.length - 1; i++) {
            totalDist += latLngs[i].distanceTo(latLngs[i+1]);
        }
        this.tourDistanceChanged.emit(totalDist / 1000);
    });

    setTimeout(() => this.map?.invalidateSize(), 100);
  }
// 👇 DODAJ OVU NOVU METODU (posle setWaypoints metode)
setSimpleMarkers(markers: any[], fitBounds: boolean = true): void {
  if (!this.map) return;

  // Ukloni stare markere (samo ove custom, ne diraj waypoint markere)
  this.markers.forEach(marker => marker.removeFrom(this.map!));
  this.markers = [];

  // Definiši ikone za različite tipove
  const getMarkerIcon = (type: string, name?: string) => {
    // Specijalna boja za korisnikovu poziciju
    if (name && name.includes('Your Position')) {
      return L.icon({
        iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png`,
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });
    }
    
    const iconColors: { [key: string]: string } = {
      'Social': 'blue',
      'Misc': 'orange',
      'Location': 'green',
      'Quiz': 'violet'
    };
    const color = iconColors[type] || 'red';
    
    return L.icon({
      iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
  };

  // Dodaj nove markere BEZ rutiranja
  markers.forEach(m => {
    const latLng = L.latLng(m.latitude, m.longitude);
    const markerIcon = m.type ? getMarkerIcon(m.type, m.name) : undefined;
    const marker = L.marker(latLng, markerIcon ? { icon: markerIcon } : {}).addTo(this.map!);
    marker.bindPopup(`<b>${m.name}</b><br>${m.description || ''}`);
    this.markers.push(marker);
  });

  // Fituj mapu da prikaže sve markere samo ako je traženo
  if (fitBounds && this.markers.length > 0) {
    const group = L.featureGroup(this.markers);
    this.map!.fitBounds(group.getBounds().pad(0.1));
  }
}
  private travelTypes: { mode: TravelType, profile: string }[] = [
    { mode: TravelType.CAR, profile: 'driving' }
  ];

   calculateDurations(): void {
    if (!this.map || this.markers.length < 2) return;
    const latLngs = this.markers.map(m => m.getLatLng());
    const coords = latLngs.map(ll => `${ll.lng},${ll.lat}`).join(';');
    const results: { travelType: TravelType, minutes: number }[] = [];

    const queryProfile = async (profile: string) => {
      try {
        let url = '';
        if (this.mapboxKey) {
            const mbProfile = profile === 'driving' ? 'mapbox/driving' : 'mapbox/walking';
            url = `https://api.mapbox.com/directions/v5/${mbProfile}/${coords}?alternatives=false&geometries=geojson&overview=false&access_token=${this.mapboxKey}`;
        } else {
            url = `https://router.project-osrm.org/route/v1/${profile}/${coords}?overview=false`;
        }

        const res = await fetch(url);
        if (!res.ok) return undefined;
        const json = await res.json();
        if (!json.routes || json.routes.length === 0) return undefined;
        return Math.round(json.routes[0].duration / 60);
      } catch (_) {
        return undefined;
      }
    };

    Promise.all(this.travelTypes.map(async tt => {
      const minutes = await queryProfile(tt.profile);
      return { mode: tt.mode, minutes };
    })).then(list => {
      list.forEach(item => {
        if (item.minutes !== undefined) results.push({ travelType: item.mode, minutes: item.minutes });
      });
      console.log('Calculated durations', results);
      this.tourDurationsCalculated.emit(results);
    }).catch(() => this.tourDurationsCalculated.emit(results));
  }

  // Metode za privremeni marker
  addTemporaryMarker(lat: number, lng: number): void {
    if (!this.map) return;
    
    // Ukloni prethodni privremeni marker ako postoji
    if (this.temporaryMarker) {
      this.temporaryMarker.removeFrom(this.map);
    }

    // Kreiraj novi plavi marker (različit od običnih markera)
    const blueIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    this.temporaryMarker = L.marker([lat, lng], { icon: blueIcon })
      .addTo(this.map)
      .bindPopup('Click "Add Point" to confirm this location')
      .openPopup();
  }

  removeTemporaryMarker(): void {
    if (this.temporaryMarker && this.map) {
      this.temporaryMarker.removeFrom(this.map);
      this.temporaryMarker = undefined;
    }
  }
}
