import { Component, OnInit } from '@angular/core';
import { ShoppingCartService } from '../shopping-cart.service';
import { OrderItem, ShoppingCart, BundleOrderItem } from '../model/shopping-cart.model';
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
  isRemovingBundleId: number | null = null;
  isProcessingCheckout = false;
  appliedCouponCode: string = '';
  couponInputValue: string = '';
  couponDiscount: number = 0;
  appliedCoupon: Coupon | null = null;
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
    // Keep the view in sync with cart state immediately
    this.shoppingCartService.cart$.subscribe(cart => {
      this.shoppingCart = cart;
    });
    this.getCart();
    this.getWallet();
    this.loadActiveSales();
  }

  loadActiveSales(): void {
    this.saleService.getActiveSales().subscribe({
      next: (sales) => {
        // Build discount map for tours (used for display purposes only)
        sales.forEach(sale => {
          sale.tourIds.forEach(tourId => {
            this.saleDiscounts[tourId] = Math.max(this.saleDiscounts[tourId] || 0, sale.discountPercent);
          });
        });
        // Backend now handles sale pricing in checkout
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
        this.previewTotalPrice = 0;
        // Backend now returns sale info in OrderItemDto, no need for client-side calculation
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
      next: (response: any) => {
        // Backend returns validation result with isValid flag
        if (response && response.isValid) {
          this.couponDiscount = response.discountPercent || 0;
          this.appliedCoupon = response as any; // Store the response
          this.appliedCouponCode = this.couponInputValue;
          this.couponInputValue = '';
          
          // Use backend-calculated discounted total
          if (response.discountedTotal !== undefined) {
            this.previewTotalPrice = response.discountedTotal;
          }
          
          const savings = response.savings || 0;
          this.snackBar.open(`Kupon primenjen! Ušteda: ${savings} AC`, 'Zatvori', { duration: 3000 });
        } else {
          const message = response?.message || 'Kupon nije validan ili nije primenljiv na stavke u korpi';
          this.snackBar.open(message, 'Zatvori', { duration: 3000 });
          this.couponDiscount = 0;
          this.appliedCoupon = null;
          this.appliedCouponCode = '';
          this.previewTotalPrice = 0;
        }
      },
      error: (error) => {
        console.error('Error validating coupon:', error);
        const message = error?.error?.message || 'Kupon nije pronađen';
        this.snackBar.open(message, 'Zatvori', { duration: 3000 });
        this.couponDiscount = 0;
        this.appliedCoupon = null;
        this.appliedCouponCode = '';
        this.previewTotalPrice = 0;
      }
    });
  }

  removeCoupon(): void {
    this.appliedCouponCode = '';
    this.couponDiscount = 0;
    this.appliedCoupon = null;
    this.couponInputValue = '';
    this.previewTotalPrice = 0;
  }

  private loadCouponPreview(): void {
    if (!this.appliedCouponCode.trim()) {
      this.previewTotalPrice = 0;
      return;
    }

    this.shoppingCartService.previewCheckoutWithCoupon(this.appliedCouponCode).subscribe({
      next: (preview) => {
        const backendTotal = this.getPreviewTotal(preview);
        if (backendTotal !== null) {
          this.previewTotalPrice = backendTotal;
        } else {
          // Fallback to client-side calculation
          this.previewTotalPrice = Math.max(0, this.getTotalPrice() - this.getCouponDiscountAmount());
        }
      },
      error: (err) => {
        console.error('Failed to preview checkout with coupon:', err);
        this.previewTotalPrice = Math.max(0, this.getTotalPrice() - this.getCouponDiscountAmount());
      }
    });
  }

  private getPreviewTotal(preview: any): number | null {
    if (preview === null || preview === undefined) {
      return null;
    }

    if (typeof preview === 'number') {
      return preview;
    }

    const possibleKeys = ['discountedTotal', 'totalAfterDiscount', 'totalPrice', 'finalPrice'];
    for (const key of possibleKeys) {
      if (preview[key] !== undefined && typeof preview[key] === 'number') {
        return preview[key];
      }
    }

    return null;
  }

  getItemPrice(item: OrderItem): number {
    // Backend now provides discountedPrice directly in OrderItemDto
    if (item.discountedPrice !== undefined && item.discountedPrice !== null) {
      return item.discountedPrice;
    }
    
    // Fallback to original price
    return item.price;
  }

  getOriginalTotalPrice(): number {
    if (!this.shoppingCart) return 0;
    const toursTotal = this.shoppingCart.items.reduce((total, item) => total + item.price, 0);
    const bundlesTotal = (this.shoppingCart.bundleItems || []).reduce((total, b) => total + b.price, 0);
    return toursTotal + bundlesTotal;
  }

  getTotalSaleDiscount(): number {
    if (!this.shoppingCart) return 0;
    let totalDiscount = 0;
    this.shoppingCart.items.forEach(item => {
      // Use backend-provided discounted price
      if (item.discountedPrice !== undefined && item.discountedPrice !== null) {
        totalDiscount += (item.price - item.discountedPrice);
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
    (this.shoppingCart.bundleItems || []).forEach(b => {
      total += b.price;
    });
    return total;
  }

  getCouponDiscountAmount(): number {
    // Use backend-calculated savings if available
    if (this.appliedCoupon && (this.appliedCoupon as any).savings !== undefined) {
      return (this.appliedCoupon as any).savings;
    }
    
    // Fallback: if we only have discount percent but no backend calculation
    if (this.couponDiscount <= 0 || !this.shoppingCart) return 0;
    return this.getTotalPrice() * (this.couponDiscount / 100);
  }

  getDisplayPrice(): number {
    const hasServerPreview = this.previewTotalPrice > 0;
    let price = hasServerPreview ? this.previewTotalPrice : this.getTotalPrice();

    if (!hasServerPreview && this.couponDiscount > 0) {
      price -= this.getCouponDiscountAmount();
    }

    return Math.max(0, price);
  }

  checkout(): void {
    const itemCount = (this.shoppingCart?.items?.length || 0) + (this.shoppingCart?.bundleItems?.length || 0);
    if (!this.shoppingCart || itemCount === 0) {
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
        this.appliedCoupon = null;
        this.appliedCouponCode = '';
        this.couponInputValue = '';
        this.previewTotalPrice = 0;
        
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

  removeBundle(item: BundleOrderItem): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { message: `Are you sure you want to remove bundle ${item.bundleName} from your cart?` }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.isRemovingBundleId = item.bundleId;

        this.shoppingCartService.removeBundleFromCart(item.bundleId).subscribe({
          next: (cart) => {
            this.shoppingCart = cart;
            this.isRemovingBundleId = null;
            this.snackBar.open('Bundle is removed from your cart!', 'Close', { duration: 3000 });
          },
          error: (error) => {
            console.error('Failed to remove bundle from cart:', error);
            this.isRemovingBundleId = null;
            this.snackBar.open('Could not remove bundle. Please try again.', 'Close', { duration: 3000 });
          }
        });
      }
    });
  }

}
