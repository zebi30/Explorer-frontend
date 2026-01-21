import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TourDistanceSearchComponent } from './tour-distance-search/tour-distance-search.component';

const routes: Routes = [
  {
    path: 'search-distance',
    component: TourDistanceSearchComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MarketplaceRoutingModule { }
