import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart } from '../model/shopping-cart.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../administration/confirm-dialog/confirm-dialog.component';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.css']
})
export class ShoppingCartComponent implements OnInit {
  shoppingCart: ShoppingCart | null = null;
  isLoading = false;
  isRemovingItemId: number | null = null;

  constructor(private shoppingCartService: ShoppingCartService, private dialog: MatDialog, private snackBar: MatSnackBar) { }

  ngOnInit(): void {
    this.getCart();
  }

  getCart(): void {
    this.isLoading = true;
    this.shoppingCartService.getCart().subscribe({
      next: (cart) => {
        this.shoppingCart = cart;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Failed to load shopping cart:', error);
        this.isLoading = false;
        this.snackBar.open(
          'Nije moguće učitati korpu. Pokušajte ponovo kasnije.',
          'Zatvori',
          { duration: 3000 }
        );
      }
    });
  }

  removeFromCart(item: OrderItem): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Are you sure you want to remove ${item.tourName} from your cart?` }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.isRemovingItemId = item.tourId;

        this.shoppingCartService.removeFromCart(item.tourId).subscribe({
          next: (cart) => {
            this.shoppingCart = cart;
            this.isRemovingItemId = null;

            this.snackBar.open(
              'Tura je obrisana iz korpe!',
              'Zatvori',
              { duration: 3000 }
            );
          },
          error: (error) => {
            console.error('Failed to remove item from cart:', error);
            this.isRemovingItemId = null;
            
            let message = 'Nije moguće ukloniti stavku iz korpe. Pokušajte ponovo.';
            if (error.status === 404) {
              message = 'Korpa više ne postoji. Osvežite stranicu.';
            }

            this.snackBar.open(
              message,
              'Zatvori',
              { duration: 3000 }
            );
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
