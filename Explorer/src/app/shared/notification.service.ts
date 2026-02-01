import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  constructor(private snackBar: MatSnackBar) {}

  success(message: string, actionLabel = 'OK'): void {
    this.snackBar.open(message, actionLabel, {
      duration: 3000,
      panelClass: ['snackbar-success']
    });
  }

  info(message: string, actionLabel = 'Close'): void {
    this.snackBar.open(message, actionLabel, {
      duration: 4000
    });
  }

  error(message: string, actionLabel = 'Close'): void {
    this.snackBar.open(message, actionLabel, {
      duration: 5000,
      panelClass: ['snackbar-error']
    });
  }

  handleHttpError(error: HttpErrorResponse, fallback?: string): void {
    this.error(this.mapHttpErrorMessage(error, fallback));
  }

  private mapHttpErrorMessage(error: HttpErrorResponse, fallback?: string): string {
    if (!error) {
      return fallback || 'Doslo je do greske, pokusaj ponovo.';
    }
    if (error.status === 400) return 'Neispravni podaci. Proverite unos i pokusajte ponovo.';
    if (error.status === 401 || error.status === 403) return 'Niste autorizovani.';
    if (error.status === 404) return 'Nije pronadjeno.';
    if (error.status === 409) return 'Vec postoji / konflikt.';
    if (error.status >= 500) return 'Doslo je do greske, pokusaj ponovo.';
    return fallback || 'Doslo je do greske, pokusaj ponovo.';
  }
}
