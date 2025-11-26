import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TouristMapComponent } from './tourist-map/tourist-map.component';
import { SharedModule } from 'src/app/shared/shared.module';



@NgModule({
  declarations: [
    TouristMapComponent
  ],
  imports: [
    CommonModule,
    SharedModule
  ]
})
export class MarketplaceModule { }
