import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NotificationDto } from './model/notification.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  getUnreadNotifications(): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>(`${this.apiHost}notifications/unread`);
  }

  markAsRead(notificationId: number): Observable<NotificationDto> {
    return this.http.put<NotificationDto>(`${this.apiHost}notifications/${notificationId}/mark-as-read`, {});
  }
}