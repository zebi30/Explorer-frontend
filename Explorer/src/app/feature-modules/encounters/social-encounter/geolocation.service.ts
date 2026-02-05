import { Injectable } from '@angular/core';
import { Observable, Observer } from 'rxjs';

export interface GeolocationPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  private simulatedPosition?: GeolocationPosition;
  private isSimulatorMode = false;

  setSimulatedPosition(lat: number, lng: number): void {
    this.simulatedPosition = {
      latitude: lat,
      longitude: lng,
      accuracy: 10 // High accuracy for simulated position
    };
    this.isSimulatorMode = true;
    console.log('📍 Simulator Mode ENABLED:', this.simulatedPosition);
  }

  clearSimulatedPosition(): void {
    this.simulatedPosition = undefined;
    this.isSimulatorMode = false;
    console.log('📍 Simulator Mode DISABLED - Using real GPS');
  }

  getCurrentPosition(): Observable<GeolocationPosition> {
    return new Observable((observer: Observer<GeolocationPosition>) => {
      // Use simulated position if simulator mode is enabled
      if (this.isSimulatorMode && this.simulatedPosition) {
        console.log('📍 Using SIMULATED position:', this.simulatedPosition);
        observer.next(this.simulatedPosition);
        observer.complete();
        return;
      }

      if (!navigator.geolocation) {
        observer.error('Geolocation is not supported by your browser');
        return;
      }

      console.log('📍 Using REAL GPS position');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          observer.next({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
          observer.complete();
        },
        (error) => {
          observer.error(error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  }

  watchPosition(): Observable<GeolocationPosition> {
    return new Observable((observer: Observer<GeolocationPosition>) => {
      if (!navigator.geolocation) {
        observer.error('Geolocation is not supported by your browser');
        return;
      }

      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          observer.next({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          observer.error(error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );

      // Cleanup function
      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    });
  }

  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in meters
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}