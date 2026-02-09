import { Component, OnInit, OnDestroy } from '@angular/core';
import { EMPTY, interval, of, Subscription } from 'rxjs';
import { catchError, startWith, switchMap, take } from 'rxjs/operators';
import { NotificationDto } from 'src/app/shared/model/notification.model';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { AuthorProblemService } from 'src/app/feature-modules/tour-authoring/author-problem.service';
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
  pageSize: number = 10;
  visibleCount: number = 10;
  private pollSubscription: Subscription;
  private refreshSubscription: Subscription;

  constructor(
    private notificationService: NotificationService,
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
          this.visibleCount = this.pageSize;
          return EMPTY;
        }
        return interval(30000).pipe(
          startWith(0),
          switchMap(() => this.notificationService.getAllNotifications())
        );
      })
    ).subscribe((notifications: NotificationDto[]) => {
      this.setNotifications(notifications);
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
    this.notificationService.getAllNotifications().subscribe((notifications: NotificationDto[]) => {
      this.setNotifications(notifications);
    });
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  openNotifications(): void {
    this.router.navigate(['/notifications']);
    this.showNotifications = false;
  }

  private openPreferencesRecommendations(): void {
    this.router.navigate(['/preferences'], { queryParams: { tab: 'recommendations' } });
    this.showNotifications = false;
  }

  private isRecommendationsNotification(notification: NotificationDto): boolean {
    const text = `${notification.title || ''} ${notification.content || ''} ${notification.message || ''}`.toLowerCase();
    return text.includes('new tour')
      || text.includes('nove ture')
      || text.includes('preporuk')
      || text.includes('recommend');
  }

  onNotificationClick(notification: NotificationDto): void {
    this.notificationService.markAsRead(notification.id).subscribe(() => {
      this.refreshNotifications();
    });

    if (this.isRecommendationsNotification(notification)) {
      this.openPreferencesRecommendations();
      return;
    }

    const problemId = notification.referenceId;
    if (!problemId) {
      this.openNotifications();
      return;
    }

    this.authService.user$.pipe(take(1)).subscribe(user => {
      const msg = (notification.content || '').toLowerCase();

      // 1) Non-problem notifications: handle and stop
      if (this.tryHandleNonProblemNotification(notification, user)) {
        this.showNotifications = false;
        return;
      }

      // 2) Adventure Coin notifications: go to wallet
      if (msg.includes('adventure coin')) {
        this.router.navigate(['/wallet']);
        this.showNotifications = false;
        return;
      }

      // 3) If not a tour-problem message, just mark as read and stay
      if (!this.isTourProblemMessage(msg)) {
        this.showNotifications = false;
        return;
      }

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

  get displayedNotifications(): NotificationDto[] {
    return this.notifications.slice(0, this.visibleCount);
  }

  loadMore(): void {
    this.visibleCount = Math.min(this.visibleCount + this.pageSize, this.notifications.length);
  }

  private setNotifications(notifications: NotificationDto[]): void {

    const filtered = (notifications || []).filter(n => {
      const content = (n.content || '').toLowerCase();
      return !content.includes('new message');
    });

    this.notifications = filtered;
    this.unreadCount = filtered.filter(n => n.status === 'Unread').length;
    this.visibleCount = Math.min(this.pageSize, notifications.length);
  }

  private tryHandleNonProblemNotification(notification: NotificationDto, user: any): boolean {
    const msg = (notification.content || '').toLowerCase();
    const refId = notification.referenceId;

    if (!msg || refId == null) return false;

    if (this.isTourProblemMessage(msg)) return false;

    if (this.isFollowMessage(msg)) {
      this.router.navigate(['/user-profile', refId]);
      return true;
    }

    if (this.isReportedCommentMessage(msg)) {
      this.router.navigate(['/admin/comment-reports'], { queryParams: { commentId: refId } });
      return true;
    }

    if (this.isBlogMessage(msg)) {
      this.router.navigate(['/blog', refId]);
      return true;
    }

    if (this.isRepostMessage(msg)) {
      this.router.navigate(['/user-profile', notification.senderId], {
        queryParams: { post: refId }
      });
      return true;
    }

    return false;
  }

  private isTourProblemMessage(msg: string): boolean {
    return msg.includes('problem') && (msg.includes('tour') || msg.includes('tura') || msg.includes('problems'));
  }

  private isFollowMessage(msg: string): boolean {
    return msg.includes('started following you');
  }

  private isReportedCommentMessage(msg: string): boolean {
    return msg.includes('reported a comment on blog post');
  }

  private isRepostMessage(msg: string): boolean {
    return msg.includes('reposted your blog');
  }

  private isBlogMessage(msg: string): boolean {
    return (
      msg.includes('posted a new blog') ||
      msg.includes('left a comment on your blog post') ||
      (msg.includes('your blog post') && msg.includes('voted')) ||
      msg.includes('liked your comment on blog post') ||
      (msg.includes('your comment on') && msg.includes('was removed due to report'))
    );
  }
}
