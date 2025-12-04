import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart } from '../model/shopping-cart.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../administration/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.css']
})
export class ShoppingCartComponent implements OnInit {
  shoppingCart: ShoppingCart | null = null;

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
    // za uraditi 
    console.log('Proceeding to checkout...');
  }
}
