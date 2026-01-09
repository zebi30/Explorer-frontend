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
import { AdministrationModule } from '../administration/administration.module';
import { AvailableToursComponent } from './available-tours/available-tours.component';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CheckoutSuccessComponent } from './checkout-success/checkout-success.component';
import { TourDistanceSearchComponent } from './tour-distance-search/tour-distance-search.component';
import { ReactiveFormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    TouristMapComponent,
    ShoppingCartComponent,
    AvailableToursComponent,
    CheckoutSuccessComponent,
    TourDistanceSearchComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    MatCardModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    HttpClientModule,
    MatDialogModule,
    AdministrationModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule
  ]
})
export class MarketplaceModule { }
