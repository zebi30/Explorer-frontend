import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/env/environment';
import { Observable, BehaviorSubject } from 'rxjs';
import { en } from '@fullcalendar/core/internal-common';

@Injectable({
  providedIn: 'root'
})
export class UserMessagingService {
  private chatVisibleSource = new BehaviorSubject<boolean>(false);
  chatVisible$ = this.chatVisibleSource.asObservable();

  constructor(private http: HttpClient) { }

  toggleChat() {
    this.chatVisibleSource.next(!this.chatVisibleSource.value);
  }

  getFollowing(id: number) : Observable<any> {
    return this.http.get<any>(environment.apiHost + `following/following/${id}`);
  }

  getConverstation(otherUserId: number) : Observable<any> {
    return this.http.get<any>(environment.apiHost + `social-messages/${otherUserId}`);
  }

  sendMessage(message: any) : Observable<any> {
    return this.http.post<any>(environment.apiHost + `social-messages`, message)
  }
}
