import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Problem } from 'src/app/feature-modules/tour-execution/model/problem.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthorProblemService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  getProblemsForAuthor(): Observable<Problem[]> {
    return this.http.get<Problem[]>(`${this.apiHost}author/tour-problems`);
  }
}