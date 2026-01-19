import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart } from '../model/shopping-cart.model';
import { SaleService } from '../sale.service';
import { CouponService } from '../coupon.service';
import { Coupon } from '../model/coupon.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../administration/confirm-dialog/confirm-dialog.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CheckoutSuccessComponent } from '../checkout-success/checkout-success.component';
import { WalletService } from '../wallet.service';
import { Wallet } from 'src/app/shared/model/wallet.model';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.css']
})
export class ShoppingCartComponent implements OnInit {
  shoppingCart: ShoppingCart | null = null;
  wallet: Wallet | null = null;
  isLoading = false;
  isRemovingItemId: number | null = null;
  isProcessingCheckout = false;
  appliedCouponCode: string = '';
  couponInputValue: string = '';
  couponDiscount: number = 0;
  previewTotalPrice: number = 0;
  saleDiscounts: { [tourId: number]: number } = {};

  constructor(
    private walletService: WalletService,
    private shoppingCartService: ShoppingCartService,
    private saleService: SaleService,
    private couponService: CouponService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.getCart();
    this.getWallet();
    this.loadActiveSales();
  }

  loadActiveSales(): void {
    this.saleService.getActiveSales().subscribe({
      next: (sales) => {
        // Build discount map for tours
        sales.forEach(sale => {
          sale.tourIds.forEach(tourId => {
            this.saleDiscounts[tourId] = Math.max(this.saleDiscounts[tourId] || 0, sale.discountPercent);
          });
        });
      },
      error: (error) => {
        console.error('Error loading sales:', error);
      }
    });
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

  getWallet(): void {
    this.walletService.getWallet().subscribe({
      next: (wallet) => {
        this.wallet = wallet;
      },
      error: (error) => {
        console.error('Failed to load wallet:', error);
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

  applyCoupon(): void {
    if (!this.couponInputValue.trim()) {
      this.snackBar.open('Unesite kod kupona', 'Zatvori', { duration: 3000 });
      return;
    }

    this.couponService.validateCoupon(this.couponInputValue).subscribe({
      next: (coupon) => {
        if (coupon && this.isCouponValid(coupon)) {
          this.couponDiscount = coupon.discountPercent;
          this.appliedCouponCode = this.couponInputValue;
          this.couponInputValue = '';
          this.snackBar.open(`Kupon primenjen! Popust: ${coupon.discountPercent}%`, 'Zatvori', { duration: 3000 });
        } else {
          this.snackBar.open('Kupon nije validan ili je istekao', 'Zatvori', { duration: 3000 });
          this.couponDiscount = 0;
          this.appliedCouponCode = '';
        }
      },
      error: (error) => {
        console.error('Error validating coupon:', error);
        this.snackBar.open('Kupon nije pronađen', 'Zatvori', { duration: 3000 });
        this.couponDiscount = 0;
        this.appliedCouponCode = '';
      }
    });
  }

  removeCoupon(): void {
    this.appliedCouponCode = '';
    this.couponDiscount = 0;
    this.couponInputValue = '';
  }

  getItemPrice(item: OrderItem): number {
    // If backend provides discountedPrice, use it
    if (item.discountedPrice !== undefined && item.discountedPrice !== null) {
      return item.discountedPrice;
    }
    
    // If backend provides discountPercent, calculate from it
    if (item.discountPercent && item.discountPercent > 0) {
      return item.price - (item.price * (item.discountPercent / 100));
    }
    
    // Otherwise, use client-side sale discount if available
    const saleDiscount = this.saleDiscounts[item.tourId] || 0;
    if (saleDiscount > 0) {
      return item.price - (item.price * (saleDiscount / 100));
    }
    
    return item.price;
  }

  getOriginalTotalPrice(): number {
    if (!this.shoppingCart) return 0;
    return this.shoppingCart.items.reduce((total, item) => total + item.price, 0);
  }

  getTotalSaleDiscount(): number {
    if (!this.shoppingCart) return 0;
    let totalDiscount = 0;
    this.shoppingCart.items.forEach(item => {
      // Use backend discount if available
      if (item.discountPercent && item.discountPercent > 0) {
        totalDiscount += item.price * (item.discountPercent / 100);
      } else {
        // Otherwise use client-side sale discount
        const saleDiscount = this.saleDiscounts[item.tourId] || 0;
        if (saleDiscount > 0) {
          totalDiscount += item.price * (saleDiscount / 100);
        }
      }
    });
    return totalDiscount;
  }

  getTotalPrice(): number {
    if (!this.shoppingCart) return 0;
    let total = 0;
    this.shoppingCart.items.forEach(item => {
      total += this.getItemPrice(item);
    });
    return total;
  }

  getCouponDiscountAmount(): number {
    if (this.couponDiscount <= 0) return 0;
    return this.getTotalPrice() * (this.couponDiscount / 100);
  }

  getDisplayPrice(): number {
    let price = this.getTotalPrice();
    if (this.couponDiscount > 0) {
      price -= this.getCouponDiscountAmount();
    }
    return Math.max(0, price);
  }

  checkout(): void {
    if (!this.shoppingCart || this.shoppingCart.items.length === 0) {
      return;
    }

    this.isProcessingCheckout = true;
    const totalPrice = this.getDisplayPrice();

    let checkoutCall = this.appliedCouponCode.trim() 
      ? this.shoppingCartService.checkoutWithCoupon(this.appliedCouponCode)
      : this.shoppingCartService.checkout();

    checkoutCall.subscribe({
      next: (tokens) => {
        this.isProcessingCheckout = false;
        this.shoppingCart = { id: 0, touristId: 0, items: [], totalPrice: 0 };
        this.couponDiscount = 0;
        this.appliedCouponCode = '';
        this.couponInputValue = '';
        
        this.dialog.open(CheckoutSuccessComponent, {
          data: { tokens, totalPrice },
          width: '500px',
          disableClose: false
        });
        this.getWallet(); 
        this.snackBar.open(
          'New tour added to your collection!',
          'Close',
          { duration: 3000 }
        );
      },
      error: (error) => {
        this.isProcessingCheckout = false;
        console.error('Failed to complete checkout:', error);
        const errorMessage = error.error?.message || 'Payment failed. Please try again.';
        this.snackBar.open(errorMessage, 'Close', {
          duration: 5000,
        });
      }
    });
  }

  private isCouponValid(coupon: Coupon): boolean {
    // Check if coupon is active
    if (coupon.isActive === false) {
      return false;
    }
    
    // Check if coupon is expired
    if (coupon.validUntil) {
      const validUntilDate = new Date(coupon.validUntil);
      if (validUntilDate < new Date()) {
        return false;
      }
    }
    
    return true;
  }
}
