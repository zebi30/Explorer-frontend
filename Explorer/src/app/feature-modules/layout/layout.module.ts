import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HomeComponent } from './home/home.component';
import { NavbarComponent } from './navbar/navbar.component';
import { MaterialModule } from '../../infrastructure/material/material.module';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { MatBadgeModule } from '@angular/material/badge';
import { NotificationBellComponent } from './notification-bell/notification-bell.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { PreferencesModule } from '../preferences/preferences.module';

@NgModule({
  declarations: [
    HomeComponent,
    NavbarComponent,
    NotificationBellComponent,
    NotificationsComponent
  ],
  imports: [
    CommonModule,
    MaterialModule,
    RouterModule,
    SharedModule,
    MatBadgeModule,
    PreferencesModule
  ],
  exports: [
    NavbarComponent,
    HomeComponent
  ]
})
export class LayoutModule { }
