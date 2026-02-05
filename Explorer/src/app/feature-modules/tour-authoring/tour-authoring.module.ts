import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MeetupComponent } from './meetup/meetup.component';
import { MeetupFormComponent } from './meetup-form/meetup-form.component';
import { MarkdownModule } from 'ngx-markdown';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { RouterModule, Routes } from '@angular/router';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MeetupInfoComponent } from './meetup-info/meetup-info.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { TourComponent } from './authoring/tours/tour.component';
import { TourFormComponent } from './authoring/tour-form/tour-form.component';
import { AuthorProblemListComponent } from './author-problem-list/author-problem-list.component';
import { AuthorTourDetailsComponent } from './authoring/tour-details/author-tour-details.component';
import { ProblemMessagingModule } from '../problem-messaging/problem-messaging.module';
import { MatTabsModule } from '@angular/material/tabs';
import { TourEquipmentComponent } from './authoring/tour-equipment/tour-equipment.component';
import { TourKeyPointsComponent } from './authoring/tour-key-points/tour-key-points.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthorFacilityComponent } from './author-facility/author-facility.component';
import { AuthorFacilityFormComponent } from './author-facility-form/author-facility-form.component';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatCardModule } from '@angular/material/card';
import { PublishedToursComponent } from './published-tours/published-tours.component';
import { TourDetailsComponent } from './published-tours/tour-details/tour-details.component';
import { BundleListComponent } from './bundle/bundle-list/bundle-list.component';
import { BundleFormComponent } from './bundle/bundle-form/bundle-form.component';
import { CouponListComponent } from './coupon/coupon-list/coupon-list.component';
import { CouponFormComponent } from './coupon/coupon-form/coupon-form.component';
import { SaleListComponent } from './sale/sale-list/sale-list.component';
import { SaleFormComponent } from './sale/sale-form/sale-form.component';
import { MatTableModule } from '@angular/material/table';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BundlesCatalogComponent } from '../marketplace/bundles-catalog/bundles-catalog.component';
import { TourPlannerComponent } from './tour-planner/tour-planner.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { EventCardComponent } from './tour-planner/event-card/event-card.component';
import { SidebarComponent } from './tour-planner/sidebar/sidebar.component';
import { SavedToursComponent } from './published-tours/saved-tours/saved-tours.component';
import { PopoutComponent } from './tour-planner/popout/popout.component';

const routes: Routes = [
  { path: 'meetups', component: MeetupComponent },
  { path: 'facilities', component: AuthorFacilityComponent },
  { path: 'bundles', component: BundleListComponent },
  { path: 'bundles/new', component: BundleFormComponent },
  { path: 'bundles/:id/edit', component: BundleFormComponent },
  { path: 'bundles-catalog', component: BundlesCatalogComponent },
  { path: 'coupons', component: CouponListComponent },
  { path: 'coupons/new', component: CouponFormComponent },
  { path: 'coupons/:id/edit', component: CouponFormComponent },
  { path: 'sales', component: SaleListComponent },
  { path: 'sales/new', component: SaleFormComponent },
  { path: 'sales/:id/edit', component: SaleFormComponent },
];

@NgModule({
  declarations: [
    MeetupComponent,
    MeetupFormComponent,
    MeetupInfoComponent,
    TourComponent,
    TourFormComponent,
    AuthorTourDetailsComponent,
    AuthorProblemListComponent,
    TourEquipmentComponent,
    TourKeyPointsComponent,
    AuthorFacilityComponent,
    AuthorFacilityFormComponent,
    PublishedToursComponent,
    TourDetailsComponent,
    BundleListComponent,
    BundleFormComponent,
    CouponListComponent,
    CouponFormComponent,
    SaleListComponent,
    SaleFormComponent,
    TourPlannerComponent,
    EventCardComponent,
    SidebarComponent,
    SavedToursComponent,
    PopoutComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FormsModule,
    MarkdownModule.forRoot(),
    MaterialModule,
    MatTabsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    MatDialogModule,
    MatButtonModule,
    MatToolbarModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCheckboxModule,
    MatCardModule,
    MatTableModule,
    MatRadioModule,
    MatIconModule,
    MatTooltipModule,
    RouterModule.forChild(routes),
    SharedModule,
    ProblemMessagingModule,
    FullCalendarModule
  ],
  exports: [
    TourComponent,
    TourFormComponent,
    MeetupComponent
  ]
})
export class TourAuthoringModule { }

