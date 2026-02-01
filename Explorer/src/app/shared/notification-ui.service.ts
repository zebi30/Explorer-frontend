import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class NotificationUiService {
  constructor(private snackBar: MatSnackBar) {}

  notifyError(feature: string, reason: string, action: string, actionLabel?: string): void {
    // Intentionally no-op: global error snackbars are permanently disabled.
    void feature;
    void reason;
    void action;
    void actionLabel;
  }

  notifyInfo(message: string, actionLabel?: string): void {
    // Intentionally no-op: all snackbars are permanently disabled.
    void message;
    void actionLabel;
  }
}
