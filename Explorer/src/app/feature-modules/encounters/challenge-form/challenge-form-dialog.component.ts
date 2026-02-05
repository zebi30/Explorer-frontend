import { Component, Inject, EventEmitter, Output } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ChallengeDto } from '../challenge.model';

@Component({
  selector: 'app-challenge-form-dialog',
  template: `
    <div class="dialog-container">
      <div class="dialog-header">
        <h2 mat-dialog-title>{{ data.challenge ? 'Edit Encounter' : 'Add New Encounter' }}</h2>
        <button mat-icon-button (click)="onClose()">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <mat-dialog-content>
        <app-challenge-form 
          [challenge]="data.challenge" 
          (save)="onSave($event)" 
          (cancel)="onClose()"
          (imageSelected)="onImageSelected($event)">
        </app-challenge-form>
      </mat-dialog-content>
    </div>
  `,
  styles: [`
    .dialog-container {
      display: flex;
      flex-direction: column;
      max-height: 85vh;
    }

    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 16px 8px 24px;
      border-bottom: 1px solid #e0e0e0;
    }

    .dialog-header h2 {
      margin: 0;
      font-family: var(--font-heading);
      color: var(--color-primary);
      font-size: 24px;
    }

    mat-dialog-content {
      padding: 0 !important;
      overflow-y: auto;
      flex: 1;
    }

    ::ng-deep .dialog-container .form-container {
      max-width: 100%;
      margin: 0;
      padding: 24px;
    }
  `]
})
export class ChallengeFormDialogComponent {
  @Output() save = new EventEmitter<ChallengeDto>();
  @Output() imageSelected = new EventEmitter<File>();

  constructor(
    public dialogRef: MatDialogRef<ChallengeFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { challenge?: ChallengeDto }
  ) {}

  onSave(challenge: ChallengeDto): void {
    this.save.emit(challenge);
    this.dialogRef.close();
  }

  onClose(): void {
    this.dialogRef.close();
  }

  onImageSelected(file: File): void {
    this.imageSelected.emit(file);
  }
}
