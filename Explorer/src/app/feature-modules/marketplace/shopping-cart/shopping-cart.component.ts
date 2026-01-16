import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart } from '../model/shopping-cart.model';
import { CouponService } from '../coupon.service';
import { Coupon } from '../model/coupon.model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../administration/confirm-dialog/confirm-dialog.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CheckoutSuccessComponent } from '../checkout-success/checkout-success.component';
import { WalletService } from '../wallet.service';
import { Wallet } from 'src/app/shared/model/wallet.model';
import { MarketplaceService } from '../marketplace.service';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';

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
  previewOriginalPrice: number = 0;
  tourDiscounts: { [tourId: number]: number } = {};

  constructor(
    private walletService: WalletService,
    private shoppingCartService: ShoppingCartService,
    private marketplaceService: MarketplaceService,
    private couponService: CouponService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.getCart();
    this.getWallet();
    this.loadTourDiscounts();
  }

  loadTourDiscounts(): void {
    this.marketplaceService.getTours(1, 100).subscribe({
      next: (result: any) => {
        const tours: Tour[] = result.results || result || [];
        tours.forEach(tour => {
          if (tour.id && tour.discountPercent) {
            this.tourDiscounts[tour.id] = tour.discountPercent;
            console.log(`Shopping cart: Tour ${tour.id} has ${tour.discountPercent}% discount`);
          }
        });
      },
      error: (error) => {
        console.error('Error loading tour discounts:', error);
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
      this.snackBar.open('Enter coupon code', 'Close', { duration: 3000 });
      return;
    }

    console.log('Previewing coupon:', this.couponInputValue);
    this.shoppingCartService.previewCheckoutWithCoupon(this.couponInputValue).subscribe({
      next: (preview) => {
        console.log('Coupon preview response:', preview);
        
        this.appliedCouponCode = this.couponInputValue.trim();
        this.couponDiscount = preview.discountPercent || 0;
        
        // Apply coupon percentage on current cart total (which already has sale discount)
        const currentTotal = this.getTotalPrice(); // e.g., 85 AC (with sale)
        const couponDiscountAmount = currentTotal * (this.couponDiscount / 100); // e.g., 85 * 10% = 8.5 AC
        this.previewTotalPrice = currentTotal - couponDiscountAmount; // e.g., 85 - 8.5 = 76.5 AC
        this.previewOriginalPrice = preview.originalTotalPrice || 0; // 100 AC
        
        console.log(`Coupon ${this.couponDiscount}% applied on ${currentTotal} AC = ${this.previewTotalPrice} AC (saving ${couponDiscountAmount} AC)`);
        this.snackBar.open(`Coupon applied! Additional ${this.couponDiscount}% off`, 'Close', { duration: 4000 });
      },
      error: (error) => {
        console.error('Error previewing coupon:', error);
        const errorMessage = error.error?.message || error.error || 'Invalid or expired coupon';
        this.snackBar.open(errorMessage, 'Close', { duration: 4000 });
        this.couponInputValue = '';
        this.appliedCouponCode = '';
        this.couponDiscount = 0;
        this.previewTotalPrice = 0;
        this.previewOriginalPrice = 0;
      }
    });
  }

  removeCoupon(): void {
    this.appliedCouponCode = '';
    this.couponInputValue = '';
    this.couponDiscount = 0;
    this.previewTotalPrice = 0;
    this.previewOriginalPrice = 0;
  }

  getItemPrice(item: OrderItem): number {
    let price = item.price;
    const saleDiscount = this.tourDiscounts[item.tourId] || 0;
    if (saleDiscount > 0) {
      const discountedPrice = price - (price * (saleDiscount / 100));
      console.log(`Cart item ${item.tourName}: original=${price}, discount=${saleDiscount}%, final=${discountedPrice}`);
      return discountedPrice;
    }
    return price;
  }

  getTotalPrice(): number {
    if (!this.shoppingCart) return 0;
    let total = 0;
    this.shoppingCart.items.forEach(item => {
      total += this.getItemPrice(item);
    });
    return total;
  }

  getDisplayPrice(): number {
    // If coupon is applied, show preview price, otherwise show total
    return this.previewTotalPrice > 0 ? this.previewTotalPrice : this.getTotalPrice();
  }

  getOriginalPriceForDisplay(): number {
    // If coupon is applied, use backend's original price, otherwise use cart total
    return this.previewOriginalPrice > 0 ? this.previewOriginalPrice : this.getTotalPrice();
  }

  getTotalDiscount(): number {
    if (this.previewOriginalPrice > 0 && this.previewTotalPrice > 0) {
      return this.previewOriginalPrice - this.previewTotalPrice;
    }
    return 0;
  }

  getSaleDiscount(): number {
    // Calculate total sale discount (original price - current price with sales)
    if (!this.shoppingCart) return 0;
    let totalSaleDiscount = 0;
    this.shoppingCart.items.forEach(item => {
      const saleDiscount = this.tourDiscounts[item.tourId] || 0;
      if (saleDiscount > 0) {
        totalSaleDiscount += item.price * (saleDiscount / 100);
      }
    });
    return totalSaleDiscount;
  }

  getCouponDiscount(): number {
    // Coupon discount = percentage applied on already-discounted price
    if (this.couponDiscount === 0) return 0;
    const currentTotal = this.getTotalPrice(); // e.g., 85 AC (with sale)
    return currentTotal * (this.couponDiscount / 100); // e.g., 85 * 10% = 8.5 AC
  }

  getSavings(): number {
    if (this.previewTotalPrice > 0) {
      return this.getTotalPrice() - this.previewTotalPrice;
    }
    return 0;
  }

  checkout(): void {
    if (!this.shoppingCart || this.shoppingCart.items.length === 0) {
      return;
    }

    this.isProcessingCheckout = true;
    const totalPrice = this.getTotalPrice();

    console.log('Starting checkout with coupon code:', this.appliedCouponCode || 'none');
    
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
          'Purchase completed successfully!',
          'Close',
          { duration: 3000 }
        );
      },
      error: (error) => {
        this.isProcessingCheckout = false;
        console.error('Failed to complete checkout:', error);
        const errorMessage = error.error?.message || error.error || 'Payment failed. Please try again.';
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
