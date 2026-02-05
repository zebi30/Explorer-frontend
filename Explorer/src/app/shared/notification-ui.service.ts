import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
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

  success(message: string, actionLabel: string = 'Close'): void {
    this.openSnackBar(message, actionLabel, ['snackbar-success'], 4000);
  }

  info(message: string, actionLabel: string = 'Close'): void {
    this.openSnackBar(message, actionLabel, undefined, 4000);
  }

  handleHttpError(error: unknown, fallbackMessage: string = 'Doslo je do greske. Pokusajte ponovo.'): void {
    const message = this.extractErrorMessage(error) || fallbackMessage;
    this.openSnackBar(message, 'Close', ['snackbar-error'], 8000);
  }

  private openSnackBar(message: string, actionLabel: string, panelClass?: string[], duration: number = 5000): void {
    this.snackBar.open(message, actionLabel, {
      duration,
      panelClass
    });
  }

  private extractErrorMessage(error: unknown): string | null {
    if (!error) {
      return null;
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const payload = error.error;
      if (typeof payload === 'string') {
        return payload;
      }
      if (payload && typeof payload === 'object') {
        const payloadMessage = (payload as { message?: string; error?: string; details?: string }).message
          || (payload as { error?: string }).error
          || (payload as { details?: string }).details;
        if (payloadMessage) {
          return payloadMessage;
        }
      }
      return error.message || null;
    }

    if (typeof error === 'object') {
      const message = (error as { message?: string; error?: string }).message
        || (error as { error?: string }).error;
      if (message) {
        return message;
      }
    }

    return null;
  }
}
