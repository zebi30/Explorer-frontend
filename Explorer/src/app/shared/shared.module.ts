import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MapComponent } from './map/map.component';
import { PageShellComponent } from './page-shell/page-shell.component';



@NgModule({
  declarations: [
    MapComponent,
    PageShellComponent
  ],
  imports: [
    CommonModule
  ],
  exports: [
    MapComponent,
    PageShellComponent
  ]
})
export class SharedModule { }
