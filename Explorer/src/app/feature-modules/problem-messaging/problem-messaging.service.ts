import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PagedResult, TourProblemMessageDto } from './model/tour-problem-message.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class ProblemMessagingService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  getMessages(problemId: number): Observable<PagedResult<TourProblemMessageDto>> {
    return this.http.get<PagedResult<TourProblemMessageDto>>(`${this.apiHost}tour-problem-messages/${problemId}`);
  }

  sendMessage(message: TourProblemMessageDto): Observable<TourProblemMessageDto> {
    return this.http.post<TourProblemMessageDto>(`${this.apiHost}tour-problem-messages`, message);
  }
}