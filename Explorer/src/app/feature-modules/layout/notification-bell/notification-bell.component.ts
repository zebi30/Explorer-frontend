import { Component, OnInit, OnDestroy } from '@angular/core';
import { EMPTY, interval, of, Subscription } from 'rxjs';
import { catchError, startWith, switchMap, take } from 'rxjs/operators';
import { NotificationDto } from 'src/app/shared/model/notification.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { AuthorProblemService } from 'src/app/feature-modules/tour-authoring/author-problem.service';
import { NotificationsApiService } from 'src/app/shared/notifications-api.service';
import { NotificationService } from 'src/app/shared/notification.service';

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
    private notificationsApi: NotificationsApiService,
    private notifier: NotificationService,
    private router: Router,
    private authService: AuthService,
    private authorProblemService: AuthorProblemService
  ) { }

  ngOnInit(): void {
    this.pollSubscription = this.authService.user$.pipe(
      switchMap(user => {
        if (!user || !user.role) {
          this.notifications = [];
          this.unreadCount = 0;
          return EMPTY;
        }
        return interval(30000).pipe(
          startWith(0),
          switchMap(() =>
            this.notificationsApi.getMyNotifications(20).pipe(
              catchError(error => {
                this.notifier.handleHttpError(error);
                return of([]);
              })
            )
          )
        );
      })
    ).subscribe(notifications => {
      this.notifications = notifications || [];
      this.unreadCount = this.getUnreadCount(this.notifications);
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
    this.notificationsApi.markAsRead(notification.id).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        return of(undefined);
      })
    ).subscribe(() => {
      this.refreshNotifications();
    });

    const problemId = notification.referenceId;
    if (!problemId) {
      this.openNotifications();
      return;
    }

    this.authService.user$.pipe(take(1)).subscribe(user => {
      if (!user) {
        this.router.navigate(['/problems'], { queryParams: { problemId } });
        this.showNotifications = false;
        return;
      }

      if (user.role === 'tourist') {
        // Tourist view: open problem list with the conversation preselected
        this.router.navigate(['/problems'], { queryParams: { problemId } });
        this.showNotifications = false;
        return;
      }

      if (user.role === 'author') {
        // Author view: find the tour for this problem and open its chat
        this.authorProblemService.getProblemsForAuthor().pipe(take(1)).subscribe({
          next: problems => {
            const problem = problems.find(p => p.id === problemId);
            if (problem?.tourId) {
              this.router.navigate(
                ['/author-tours/problems', problem.tourId],
                { queryParams: { problemId } }
              );
            } else {
              // Fallback: open author tours list
              this.router.navigate(['/author-tours']);
            }
            this.showNotifications = false;
          },
          error: () => {
            this.router.navigate(['/author-tours']);
            this.showNotifications = false;
          }
        });
        return;
      }

      // Default fallback
      this.router.navigate(['/problems'], { queryParams: { problemId } });
      this.showNotifications = false;
    });
  }

  openNotifications(): void {
    this.router.navigate(['/notifications']);
    this.showNotifications = false;
  }

  private refreshNotifications(): void {
    this.notificationsApi.getMyNotifications(20).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        return of([]);
      })
    ).subscribe(notifications => {
      this.notifications = notifications || [];
      this.unreadCount = this.getUnreadCount(this.notifications);
    });
  }

  private getUnreadCount(notifications: NotificationDto[]): number {
    return notifications.filter(notification => !this.isRead(notification)).length;
  }

  private isRead(notification: NotificationDto): boolean {
    if (notification.isRead !== undefined && notification.isRead !== null) {
      return notification.isRead;
    }
    if (notification.status) {
      return notification.status.toLowerCase() === 'read';
    }
    return false;
  }
}
