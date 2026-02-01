import { Injectable } from '@angular/core';
import { MatSnackBarRef, SimpleSnackBar } from '@angular/material/snack-bar';
import { Observable, of } from 'rxjs';

@Injectable()
export class NoopMatSnackBar {
  open(): MatSnackBarRef<SimpleSnackBar> {
    const ref = {
      afterDismissed: (): Observable<{ dismissedByAction: boolean }> => of({ dismissedByAction: false }),
      onAction: (): Observable<void> => of(void 0),
      dismiss: (): void => {}
    };
    return ref as MatSnackBarRef<SimpleSnackBar>;
  }

  dismiss(): void {}

  dismissAll(): void {}
}
