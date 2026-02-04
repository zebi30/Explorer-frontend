import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { NotificationDto } from './model/notification.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly apiHost = environment.apiHost;
  private refreshNotifications$ = new Subject<void>();

  constructor(private http: HttpClient) { }

  getRefreshObservable(): Observable<void> {
    return this.refreshNotifications$.asObservable();
  }

  triggerRefresh(): void {
    this.refreshNotifications$.next();
  }

  getUnreadNotifications(): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>(`${this.apiHost}notifications/unread`);
  }

  getAllNotifications(): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>(`${this.apiHost}notifications`);
  }

  markAsRead(notificationId: number): Observable<NotificationDto> {
    return this.http.put<NotificationDto>(`${this.apiHost}notifications/${notificationId}/mark-as-read`, {});
  }

  markAsReadAndRefresh(notificationId: number): Observable<NotificationDto> {
    const result = this.http.put<NotificationDto>(`${this.apiHost}notifications/${notificationId}/mark-as-read`, {});
    result.subscribe(() => this.triggerRefresh());
    return result;
  }
}
