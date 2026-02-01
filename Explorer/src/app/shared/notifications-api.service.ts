import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NotificationDto } from './model/notification.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationsApiService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  getMyNotifications(limit = 20): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>(`${this.apiHost}notifications/me?limit=${limit}`);
  }

  markAsRead(notificationId: number): Observable<void> {
    return this.http.put<void>(`${this.apiHost}notifications/${notificationId}/read`, {});
  }
}
