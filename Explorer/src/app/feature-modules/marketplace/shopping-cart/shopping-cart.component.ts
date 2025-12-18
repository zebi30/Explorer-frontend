import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart } from '../model/shopping-cart.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../administration/confirm-dialog/confirm-dialog.component';
import { CheckoutSuccessComponent } from '../checkout-success/checkout-success.component';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.css']
})
export class ShoppingCartComponent implements OnInit {
  shoppingCart: ShoppingCart | null = null;
  isProcessingCheckout = false;

  constructor(private shoppingCartService: ShoppingCartService, private dialog: MatDialog) { }

  ngOnInit(): void {
    this.getCart();
  }

  getCart(): void {
    this.shoppingCartService.getCart().subscribe({
      next: (cart) => {
        this.shoppingCart = cart;
      },
      error: (error) => {
        console.error('Failed to load shopping cart:', error);
      }
    });
  }

  removeFromCart(item: OrderItem): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Are you sure you want to remove ${item.tourName} from your cart?` }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.shoppingCartService.removeFromCart(item.tourId).subscribe({
          next: (cart) => {
            this.shoppingCart = cart;
          },
          error: (error) => {
            console.error('Failed to remove item from cart:', error);
          }
        });
      }
    });
  }

  checkout(): void {
    if (!this.shoppingCart || this.shoppingCart.items.length === 0) {
      return;
    }

    this.isProcessingCheckout = true;
    const totalPrice = this.shoppingCart.totalPrice;

    this.shoppingCartService.checkout().subscribe({
      next: (tokens) => {
        this.isProcessingCheckout = false;
        this.shoppingCart = { id: 0, touristId: 0, items: [], totalPrice: 0 };
        
        this.dialog.open(CheckoutSuccessComponent, {
          data: { tokens, totalPrice },
          width: '500px',
          disableClose: false
        });
      },
      error: (error) => {
        this.isProcessingCheckout = false;
        console.error('Failed to complete checkout:', error);
        alert('Failed to complete checkout. Please try again.');
      }
    });
  }
}
