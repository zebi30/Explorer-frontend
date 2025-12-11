import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TouristMapComponent } from './tourist-map/tourist-map.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { TourDistanceSearchComponent } from './tour-distance-search/tour-distance-search.component';
import { ReactiveFormsModule } from '@angular/forms';
import { MarketplaceRoutingModule } from './marketplace-routing.module';



@NgModule({
  declarations: [
    TouristMapComponent,
    TourDistanceSearchComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    ReactiveFormsModule,
    MarketplaceRoutingModule
  ]
})
export class MarketplaceModule { }
