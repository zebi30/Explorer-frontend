import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { environment } from 'src/env/environment';
import { QuizAnswerDto, QuizCreateDto, QuizDto, QuizEvaluationResultDto } from './authoring/quizzes/quiz.model';

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private readonly baseUrl = `${environment.apiHost}quizzes`;

  constructor(private http: HttpClient) {}

  getAllQuizzes(): Observable<QuizDto[]> {
    return this.http.get<QuizDto[]>(this.baseUrl);
  }

  getOwnedQuizzes(): Observable<QuizDto[]> {
    return this.http.get<QuizDto[]>(`${this.baseUrl}/owned`);
  }

  getQuizById(id: number): Observable<QuizDto> {
    return this.http.get<QuizDto>(`${this.baseUrl}/${id}`);
  }

  getOwnedQuizById(id: number): Observable<QuizDto> {
    return this.http.get<QuizDto>(`${this.baseUrl}/owned/${id}`);
  }

  createQuiz(quiz: QuizCreateDto): Observable<QuizDto> {
    return this.http.post<QuizDto>(this.baseUrl, quiz);
  }

  updateQuiz(id: number, quiz: QuizCreateDto): Observable<QuizDto> {
    return this.http.put<QuizDto>(`${this.baseUrl}/${id}`, quiz);
  }

  deleteQuiz(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  submitAnswers(quizId: number, payload: { quizId: number; answers: QuizAnswerDto[] }): Observable<QuizEvaluationResultDto> {
    // Prefer canonical submit route; fall back to solve alias if needed.
    return this.http.post<QuizEvaluationResultDto>(`${this.baseUrl}/${quizId}/submit`, payload).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 404 || err.status === 405) {
          // Backend now exposes an alias at /quizzes/{id}/solve.
          return this.http.post<QuizEvaluationResultDto>(`${this.baseUrl}/${quizId}/solve`, payload);
        }
        return throwError(() => err);
      })
    );
  }
}
