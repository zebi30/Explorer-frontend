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
}
