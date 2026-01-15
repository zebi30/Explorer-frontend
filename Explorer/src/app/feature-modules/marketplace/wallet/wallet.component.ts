import { Component, OnInit } from '@angular/core';
import { WalletService } from '../wallet.service';
import { Wallet } from 'src/app/shared/model/wallet.model';

@Component({
  selector: 'xp-wallet',
  templateUrl: './wallet.component.html',
  styleUrls: ['./wallet.component.css']
})
export class WalletComponent implements OnInit {
  wallet: Wallet | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(private walletService: WalletService) {}

  ngOnInit(): void {
    this.loadWallet();
  }

  loadWallet(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.walletService.getWallet().subscribe({
      next: (wallet) => {
        this.wallet = wallet;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load wallet balance.';
      }
    });
  }
}
