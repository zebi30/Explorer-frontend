import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TouristMapComponent } from './tourist-map/tourist-map.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { ShoppingCartComponent } from './shopping-cart/shopping-cart.component';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { HttpClientModule } from '@angular/common/http';
import { MatDialogModule } from '@angular/material/dialog';
import { RouterModule } from '@angular/router';
import { AdministrationModule } from '../administration/administration.module';
import { AvailableToursComponent } from './available-tours/available-tours.component';
import { MyToursComponent } from './my-tours/my-tours.component';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CheckoutSuccessComponent } from './checkout-success/checkout-success.component';
import { WalletComponent } from './wallet/wallet.component';
import { BundlesCatalogComponent } from './bundles-catalog/bundles-catalog.component';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { TourExecutionModule } from '../tour-execution/tour-execution.module';
import { TourDistanceSearchComponent } from './tour-distance-search/tour-distance-search.component';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@NgModule({
  declarations: [
    TouristMapComponent,
    ShoppingCartComponent,
    AvailableToursComponent,
    WalletComponent,
    MyToursComponent,
    CheckoutSuccessComponent,
    BundlesCatalogComponent,
    TourDistanceSearchComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule,
    MatCardModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    HttpClientModule,
    MatDialogModule,
    AdministrationModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatSelectModule,
    TourExecutionModule,
    ReactiveFormsModule
  ],
  exports: [
    BundlesCatalogComponent,
    ShoppingCartComponent,
    AvailableToursComponent,
    TouristMapComponent
  ]
})
export class MarketplaceModule { }


