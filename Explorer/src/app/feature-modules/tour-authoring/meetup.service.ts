import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PagedResult } from './model/paged-result.model';
import { environment } from '../../../env/environment';
import { Meetup } from './model/meetup.model';

@Injectable({
  providedIn: 'root'
})
export class MeetupService {
  apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  getMeetups(): Observable<PagedResult<Meetup>> {
    return this.http.get<PagedResult<Meetup>>(this.apiHost + 'tours/meetup');
  }

  createMeetup(meetup: Meetup): Observable<Meetup> {
    return this.http.post<Meetup>(this.apiHost + 'tours/meetup', meetup);
  }

  updateMeetup(meetup: Meetup): Observable<Meetup> {
    return this.http.put<Meetup>(`${this.apiHost}tours/meetup/${meetup.id}`, meetup);
  }

  deleteMeetup(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiHost}tours/meetup/${id}`);
  }
}
