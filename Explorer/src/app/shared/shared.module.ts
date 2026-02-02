import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MapComponent } from './map/map.component';
import { SearchComponent } from './search/search.component';
import { SearchCardComponent } from './search/search-card/search-card.component';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { PopUpComponent } from './pop-up/pop-up.component';


@NgModule({
  declarations: [
    MapComponent,
    SearchComponent,
    SearchCardComponent
    ,
    PopUpComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatCardModule
  ],
  exports: [
    MapComponent,
    SearchComponent,
    SearchCardComponent
    ,
    PopUpComponent
  ]
})
export class SharedModule { }
