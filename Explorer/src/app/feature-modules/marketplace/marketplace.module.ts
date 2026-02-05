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
import { TourExecutionModule } from '../tour-execution/tour-execution.module';
import { TourDistanceSearchComponent } from './tour-distance-search/tour-distance-search.component';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@NgModule({
  declarations: [
    TouristMapComponent,
    ShoppingCartComponent,
    AvailableToursComponent,
    MyToursComponent,
    CheckoutSuccessComponent,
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
    TourExecutionModule,
    ReactiveFormsModule
  ]
})
export class MarketplaceModule { }
