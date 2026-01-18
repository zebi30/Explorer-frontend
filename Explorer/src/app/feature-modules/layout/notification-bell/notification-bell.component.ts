import { Component, OnInit, OnDestroy } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { startWith, switchMap } from 'rxjs/operators';
import { NotificationService } from 'src/app/shared/notification.service';
import { NotificationDto } from 'src/app/shared/model/notification.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.component.html',
  styleUrls: ['./notification-bell.component.css']
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  notifications: NotificationDto[] = [];
  unreadCount: number = 0;
  showNotifications: boolean = false;
  private pollSubscription: Subscription;
  private refreshSubscription: Subscription;

  constructor(
    private notificationService: NotificationService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Poll for notifications every 30 seconds
    this.pollSubscription = interval(30000).pipe(
      startWith(0), // fetch immediately on component load
      switchMap(() => this.notificationService.getUnreadNotifications())
    ).subscribe(notifications => {
      this.notifications = notifications;
      this.unreadCount = notifications.length;
    });
    
    // Subscribe to manual refresh triggers
    this.refreshSubscription = this.notificationService.getRefreshObservable().subscribe(() => {
      this.refreshNotifications();
    });
  }

  ngOnDestroy(): void {
    if (this.pollSubscription) {
      this.pollSubscription.unsubscribe();
    }
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

  refreshNotifications(): void {
    this.notificationService.getUnreadNotifications().subscribe(notifications => {
      this.notifications = notifications;
      this.unreadCount = notifications.length;
    });
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  onNotificationClick(notification: NotificationDto): void {
    this.notificationService.markAsRead(notification.id).subscribe(() => {
      // After marking as read, refresh the list
      this.notificationService.getUnreadNotifications().subscribe(notifications => {
        this.notifications = notifications;
        this.unreadCount = notifications.length;
      });
    });
    
    // Route based on notification content or type
    this.navigateBasedOnNotification(notification);
    this.showNotifications = false;
  }

  private navigateBasedOnNotification(notification: NotificationDto): void {
    const content = notification.content.toLowerCase();

    // Check if it's about public entity request (key point/facility approval/rejection)
    if (content.includes('public') && (content.includes('approved') || content.includes('rejected'))) {
      // Navigate to the tour form for the specific tour using referenceId
      this.router.navigate(['/author-tours/form', notification.referenceId]);
    }
    // Check if it's about problems
    else if (content.includes('problem')) {
      this.router.navigate(['/problems']);
    }
    // Default: go to profile or problems page
    else {
      this.router.navigate(['/problems']);
    }
  }
}