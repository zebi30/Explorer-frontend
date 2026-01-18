import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/env/environment';
import { Observable, BehaviorSubject, interval, startWith, switchMap, map } from 'rxjs';
import { NotificationService } from 'src/app/shared/notification.service';

@Injectable({
  providedIn: 'root'
})
export class UserMessagingService {
  private chatVisibleSource = new BehaviorSubject<boolean>(false);
  chatVisible$ = this.chatVisibleSource.asObservable();
  
  private unreadChatCountSubject = new BehaviorSubject<number>(0);
  unreadChatCount$ = this.unreadChatCountSubject.asObservable();

  private selectedUserSource = new BehaviorSubject<any | null>(null);
  selectedUser$ = this.selectedUserSource.asObservable();

  constructor(private http: HttpClient, private notificationService: NotificationService) { }
  
  toggleChat() {
    const newValue = !this.chatVisibleSource.value;
    this.chatVisibleSource.next(newValue);

    if (!newValue) {
      this.selectedUserSource.next(null);
    } else {
      this.selectedUserSource.next(null);
    }
  }

  getFollowing(id: number) : Observable<any> {
    return this.http.get<any>(environment.apiHost + `following/following/${id}`);
  }

  getFollowers(id: number) : Observable<any> {
    return this.http.get<any>(environment.apiHost + `following/followers/${id}`);
  }

  getConverstation(otherUserId: number) : Observable<any> {
    return this.http.get<any>(environment.apiHost + `social-messages/${otherUserId}`);
  }

  sendMessage(message: any) : Observable<any> {
    return this.http.post<any>(environment.apiHost + `social-messages`, message)
  }

  openChat(user: any) {
    this.selectedUserSource.next(user);
    this.chatVisibleSource.next(true);
    this.notificationService.getUnreadNotifications().subscribe(notifications => {

    const otherUserId = user.id;

      const chatNotifications = notifications.filter(n =>
        n.content.includes('New message') &&
        n.referenceId === otherUserId
      );

      chatNotifications.forEach(n => {
        this.notificationService.markAsRead(n.id).subscribe();
      });

      this.unreadChatCountSubject.next(
        this.unreadChatCountSubject.value - chatNotifications.length
      );
    });
  }

  getUnreadChatCounts(): Observable<Record<number, number>> {
    return this.notificationService.getUnreadNotifications().pipe(
      map(notifications => {
        const map: Record<number, number> = {};

        notifications
          .filter(n => n.content.includes('New message'))
          .forEach(n => {
            const senderId = n.referenceId;
            map[senderId] = (map[senderId] || 0) + 1;
          });

        return map;
      })
    );
  }

  private pollingStarted = false;
  startUnreadPolling() {
    if (this.pollingStarted) {
      return;
    }
    this.pollingStarted = true;

    interval(5000)
      .pipe(
        startWith(0),
        switchMap(() => {
          return this.notificationService.getUnreadNotifications();
        })
      )
      .subscribe({
        next: (notifications) => {
          const chatNotifications = notifications.filter(n => n.content.includes('New message'));
          this.unreadChatCountSubject.next(chatNotifications.length);
        },
        error: (err) => {
          if (err.status === 401) {
            this.pollingStarted = false;
          }
          
          this.unreadChatCountSubject.next(0);
        }
      });
  }
}
