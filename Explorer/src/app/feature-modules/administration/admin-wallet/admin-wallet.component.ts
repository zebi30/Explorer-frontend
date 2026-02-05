import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AdminWalletService } from '../admin-wallet.service';
import { Wallet } from 'src/app/shared/model/wallet.model';

@Component({
  selector: 'xp-admin-wallet',
  templateUrl: './admin-wallet.component.html',
  styleUrls: ['./admin-wallet.component.css']
})
export class AdminWalletComponent {
  wallet: Wallet | null = null;
  previewWallet: Wallet | null = null;
  isSubmitting = false;
  isLoadingPreview = false;
  errorMessage = '';

  topUpForm = this.fb.group({
    touristId: [null, [Validators.required, Validators.min(1)]],
    amount: [null, [Validators.required, Validators.min(0.01)]]
  });

  constructor(private fb: FormBuilder, private adminWalletService: AdminWalletService) {}

  fetchBalance(): void {
    const touristId = Number(this.topUpForm.value.touristId);
    if (!touristId || touristId <= 0) {
      this.topUpForm.markAllAsTouched();
      return;
    }

    this.isLoadingPreview = true;
    this.errorMessage = '';
    this.previewWallet = null;

    this.adminWalletService.getWalletByTouristId(touristId).subscribe({
      next: (wallet) => {
        this.previewWallet = wallet;
        this.isLoadingPreview = false;
      },
      error: (err) => {
        this.isLoadingPreview = false;
        this.errorMessage = err?.error?.message || 'Failed to fetch wallet balance.';
      }
    });
  }

  submit(): void {
    if (this.topUpForm.invalid) {
      this.topUpForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    const payload = {
      touristId: Number(this.topUpForm.value.touristId),
      amount: Number(this.topUpForm.value.amount)
    };

    this.adminWalletService.topUpWallet(payload).subscribe({
      next: (wallet) => {
        this.wallet = wallet;
        this.previewWallet = wallet;
        this.isSubmitting = false;
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err?.error?.message || 'Failed to top up wallet.';
      }
    });
  }
}
