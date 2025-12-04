import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { AdminProblem } from './model/admin-problem.model';

@Injectable({
  providedIn: 'root'
})
export class AdminProblemService {

  constructor(private http: HttpClient) {}

  getAll(): Observable<AdminProblem[]> {
    return this.http.get<AdminProblem[]>(environment.apiHost + 'admin/tour-problems');
  }

  setDeadline(id: number, deadline: Date): Observable<AdminProblem> {
    return this.http.post<AdminProblem>(
      environment.apiHost + `admin/tour-problems/${id}/deadline`,
      { deadlineAt: deadline.toISOString() }
    );
  }
}
