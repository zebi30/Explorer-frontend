import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class NotificationUiService {
  constructor(private snackBar: MatSnackBar) {}

  notifyError(feature: string, reason: string, action: string, actionLabel?: string): void {
    const message = `${feature} failed. Reason: ${reason}. Action: ${action}.`;
    this.snackBar.open(message, actionLabel || 'Close', {
      duration: 8000,
      panelClass: ['snackbar-error']
    });
  }

  notifyInfo(message: string, actionLabel?: string): void {
    this.snackBar.open(message, actionLabel || 'Close', {
      duration: 5000
    });
  }
}
