import { Component, OnInit } from '@angular/core';
import { catchError, finalize, of } from 'rxjs';
import { NotificationDto } from 'src/app/shared/model/notification.model';
import { NotificationsApiService } from 'src/app/shared/notifications-api.service';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css']
})
export class NotificationsComponent implements OnInit {
  notifications: NotificationDto[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private notificationsApi: NotificationsApiService,
    private notifier: NotificationUiService
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.notificationsApi.getMyNotifications(20).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        this.errorMessage = 'Ne mogu da ucitam notifikacije. Pokusajte ponovo.';
        return of([]);
      }),
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe(notifications => {
      this.notifications = notifications || [];
    });
  }

  markAsRead(notification: NotificationDto, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (this.isRead(notification)) {
      return;
    }
    this.notificationsApi.markAsRead(notification.id).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        return of(undefined);
      })
    ).subscribe(() => {
      notification.isRead = true;
      notification.status = 'read';
    });
  }

  isRead(notification: NotificationDto): boolean {
    if (notification.isRead !== undefined && notification.isRead !== null) {
      return notification.isRead;
    }
    if (notification.status) {
      return notification.status.toLowerCase() === 'read';
    }
    return false;
  }
}
