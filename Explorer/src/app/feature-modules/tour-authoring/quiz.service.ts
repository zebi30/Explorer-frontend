import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';
import { environment } from 'src/env/environment';
import {
  OptionEvaluationDto,
  QuestionAnswerDto,
  QuestionEvaluationResultDto,
  QuizAnswerOptionDto,
  QuizDto,
  QuizEvaluationResultDto,
  QuizQuestionDto,
  SubmitQuizAnswersDto,
} from './authoring/quizzes/quiz.model';

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private readonly baseUrl = `${environment.apiHost}quizzes`;

  constructor(private http: HttpClient) { }

  getOwnedQuizzes(): Observable<QuizDto[]> {
    return this.http.get<QuizDto[]>(`${this.baseUrl}/owned`);
  }

  getQuizById(id: number): Observable<QuizDto> {
    // Some backends disallow GET /quizzes/{id} for tourists; fall back to list and pick by id.
    return this.http.get<QuizDto>(`${this.baseUrl}/${id}`).pipe(
      catchError(err => {
        if (err.status === 404 || err.status === 405) {
          return this.http.get<QuizDto[]>(this.baseUrl).pipe(
            map(quizzes => quizzes.find(q => q.id === id) as QuizDto),
            catchError(innerErr => throwError(() => innerErr))
          );
        }
        return throwError(() => err);
      })
    );
  }

  getOwnedQuiz(id: number): Observable<QuizDto> {
    // Backend variants observed:
    // 1) GET /quizzes/owned returns a list (no detail endpoint)
    // 2) GET /quizzes/{id} returns detail
    // 3) GET /quizzes/owned/{id} returns detail
    // Prefer list-first to avoid noisy 404/405 logs, then fall back to the other two shapes.
    return this.http.get<QuizDto[]>(`${this.baseUrl}/owned`).pipe(
      map(quizzes => quizzes.find(q => q.id === id)),
      switchMap(found => {
        if (found) {
          return of(found);
        }
        // Try owned/{id}
        return this.http.get<QuizDto>(`${this.baseUrl}/owned/${id}`).pipe(
          catchError(err => {
            if (err.status === 404 || err.status === 405) {
              // Try generic /quizzes/{id}
              return this.http.get<QuizDto>(`${this.baseUrl}/${id}`);
            }
            return throwError(() => err);
          })
        );
      })
    );
  }
  

  createQuiz(quiz: QuizDto): Observable<QuizDto> {
    return this.http.post<QuizDto>(this.baseUrl, quiz);
  }

  updateQuiz(quiz: QuizDto): Observable<QuizDto> {
    return this.http.put<QuizDto>(`${this.baseUrl}/${quiz.id}`, quiz);
  }

  deleteQuiz(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getAllQuizzes(): Observable<QuizDto[]> {
    return this.http.get<QuizDto[]>(this.baseUrl);
  }

  submitAnswers(quizId: number, submission: SubmitQuizAnswersDto): Observable<QuizEvaluationResultDto> {
    return this.http.post<QuizEvaluationResultDto>(`${this.baseUrl}/${quizId}/submit`, submission);
  }
}

export type { QuizDto, QuizQuestionDto, QuizAnswerOptionDto, SubmitQuizAnswersDto, QuestionAnswerDto, QuizEvaluationResultDto, QuestionEvaluationResultDto, OptionEvaluationDto };
