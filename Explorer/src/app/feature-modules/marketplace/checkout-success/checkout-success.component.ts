import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TourPurchaseToken } from '../model/shopping-cart.model';

@Component({
  selector: 'app-checkout-success',
  templateUrl: './checkout-success.component.html',
  styleUrls: ['./checkout-success.component.css']
})
export class CheckoutSuccessComponent {
  constructor(
    public dialogRef: MatDialogRef<CheckoutSuccessComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { tokens: TourPurchaseToken[], totalPrice: number }
  ) { }

  close(): void {
    this.dialogRef.close();
  }
}
