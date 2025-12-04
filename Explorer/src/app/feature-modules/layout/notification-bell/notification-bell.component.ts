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
  }

  ngOnDestroy(): void {
    if (this.pollSubscription) {
      this.pollSubscription.unsubscribe();
    }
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
    
    // For now, we assume clicking a notification should take you
    // to the page where you can see problems.
    this.router.navigate(['/problems']);
    this.showNotifications = false;
  }
}