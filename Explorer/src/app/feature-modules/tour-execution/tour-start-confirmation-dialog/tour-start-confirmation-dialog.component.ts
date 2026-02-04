import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

export interface TourStartDialogData {
  tourName: string;
}

@Component({
  selector: 'xp-tour-start-confirmation-dialog',
  templateUrl: './tour-start-confirmation-dialog.component.html',
  styleUrls: ['./tour-start-confirmation-dialog.component.css']
})
export class TourStartConfirmationDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<TourStartConfirmationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TourStartDialogData
  ) {}

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
