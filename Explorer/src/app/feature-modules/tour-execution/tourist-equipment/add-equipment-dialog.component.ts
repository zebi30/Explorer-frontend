import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Equipment } from '../../administration/model/equipment.model';

@Component({
  selector: 'xp-add-equipment-dialog',
  templateUrl: './add-equipment-dialog.component.html',
  styleUrls: ['./add-equipment-dialog.component.css']
})
export class AddEquipmentDialogComponent {
  selectedIds = new Set<number>();

  constructor(
    public dialogRef: MatDialogRef<AddEquipmentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { allEquipment: Equipment[], myEquipmentIds: Set<number> }
  ) {}

  toggleSelection(id: number): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isDisabled(id: number): boolean {
    return this.data.myEquipmentIds.has(id);
  }

  confirm(): void {
    this.dialogRef.close(Array.from(this.selectedIds));
  }

  cancel(): void {
    this.dialogRef.close();
  }
}
