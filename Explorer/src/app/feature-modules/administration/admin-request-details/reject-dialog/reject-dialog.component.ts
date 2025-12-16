import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormControl, Validators } from '@angular/forms';

@Component({
  selector: 'xp-reject-dialog',
  templateUrl: './reject-dialog.component.html',
  styleUrls: ['./reject-dialog.component.css']
})
export class RejectDialogComponent {
  commentControl = new FormControl('', [Validators.required, Validators.minLength(10)]);

  constructor(
    public dialogRef: MatDialogRef<RejectDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { requestId: number }
  ) { }

  onCancel(): void {
    this.dialogRef.close();
  }

  onReject(): void {
    if (this.commentControl.valid) {
      this.dialogRef.close({ comment: this.commentControl.value });
    }
  }
}
