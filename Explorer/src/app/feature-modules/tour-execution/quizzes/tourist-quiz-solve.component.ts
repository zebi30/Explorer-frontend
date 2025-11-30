import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { QuizDto, QuizEvaluationResultDto, QuizQuestionDto, QuizAnswerDto } from 'src/app/feature-modules/tour-authoring/authoring/quizzes/quiz.model';
import { QuizService } from 'src/app/feature-modules/tour-authoring/quiz.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'xp-tourist-quiz-solve',
  templateUrl: './tourist-quiz-solve.component.html',
  styleUrls: ['./tourist-quiz-solve.component.css'],
})
export class TouristQuizSolveComponent implements OnInit {
  quizId: number | null;
  quiz?: QuizDto;
  loading = false;
  errorMessage = '';
  validationMessage = '';
  submitting = false;
  evaluationResult?: QuizEvaluationResultDto;
  // Author preview flag avoids blocking preview because of role restrictions.
  isAuthorPreview = false;
  previewRequested = false;
  stateQuiz?: QuizDto;
  // Track selected option ids per question.
  selectedOptions: Record<number, number[]> = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService,
    private authService: AuthService
  ) {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.quizId = idParam ? Number(idParam) : null;
    const navState = this.router.getCurrentNavigation()?.extras.state as { quiz?: QuizDto } | undefined;
    this.stateQuiz = navState?.quiz;
  }

  ngOnInit(): void {
    this.previewRequested = (this.route.snapshot.queryParamMap.get('preview') || '').toLowerCase() === 'true';
    const role = (this.authService.user$.getValue().role || '').toString().toLowerCase();
    this.isAuthorPreview = this.previewRequested && (role === 'author' || role === '1');
    if (this.stateQuiz) {
      this.setQuiz(this.stateQuiz);
      return;
    }
    if (this.quizId !== null) {
      this.loadQuiz(this.quizId);
    }
  }

  onToggleOptionEvent(questionId: number, optionId: number, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const checked = !!input?.checked;
    this.onToggleOption(questionId, optionId, checked);
  }

  goBack(): void {
    // Prefer navigating to the quizzes list; fallback to history if routing fails.
    if (!this.router.navigate(['/quizzes'])) {
      history.back();
    }
  }

  private loadQuiz(id: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.validationMessage = '';
    if (this.isAuthorPreview) {
      this.quizService.getOwnedQuizById(id).subscribe({
        next: (quiz: QuizDto) => {
          this.setQuiz(quiz);
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 404 || err.status === 403) {
            // Fallback to public quiz if owned endpoint is not available.
            this.loadPublicQuiz(id);
            return;
          }
          this.errorMessage = 'Failed to load quiz.';
          this.loading = false;
        }
      });
    } else {
      this.loadPublicQuiz(id);
    }
  }

  private loadPublicQuiz(id: number): void {
    this.quizService.getQuizById(id).subscribe({
      next: (quiz: QuizDto) => this.setQuiz(quiz),
      error: (err: HttpErrorResponse) => {
        if (err.status === 405 || err.status === 404) {
          // Fallback: fetch all public quizzes and find the one by id.
          this.quizService.getAllQuizzes().subscribe({
            next: (quizzes: QuizDto[]) => {
              const found = (quizzes || []).find(q => q.id === id);
              if (found) {
                this.setQuiz(found);
                return;
              }
              this.errorMessage = 'Failed to load quiz.';
              this.loading = false;
            },
            error: () => {
              this.errorMessage = 'Failed to load quiz.';
              this.loading = false;
            }
          });
          return;
        }
        this.errorMessage = 'Failed to load quiz.';
        this.loading = false;
      }
    });
  }

  private setQuiz(quiz: QuizDto): void {
    this.quiz = quiz;
    (quiz.questions || []).forEach((q: QuizQuestionDto) => {
      if (q.id !== undefined) {
        this.selectedOptions[q.id] = [];
      }
    });
    this.loading = false;
  }

  onToggleOption(questionId: number, optionId: number, checked: boolean): void {
    const current = this.selectedOptions[questionId] || [];
    if (checked) {
      this.selectedOptions[questionId] = Array.from(new Set([...current, optionId]));
    } else {
      this.selectedOptions[questionId] = current.filter(id => id !== optionId);
    }
  }

  onSingleSelect(questionId: number, optionId: number): void {
    this.selectedOptions[questionId] = [optionId];
  }

  isOptionSelected(questionId: number, optionId: number): boolean {
    return (this.selectedOptions[questionId] || []).includes(optionId);
  }

  submit(): void {
    // Authors in preview mode should not submit answers to the tourist endpoint.
    if (this.isAuthorPreview) {
      this.validationMessage = 'Preview mode: submitting is disabled for authors.';
      return;
    }
    if (!this.quiz || this.quizId === null) {
      return;
    }

    const answers: QuizAnswerDto[] = (this.quiz.questions || []).map((q: QuizQuestionDto) => ({
      questionId: q.id as number,
      selectedOptionIds: this.selectedOptions[q.id as number] || []
    }));

    // Require at least one answer per question to avoid empty submissions.
    const hasEmpty = answers.some((a: QuizAnswerDto) => !a.selectedOptionIds.length);
    if (hasEmpty) {
      this.validationMessage = 'Please answer all questions before submitting.';
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.validationMessage = '';
    this.quizService.submitAnswers(this.quizId, { quizId: this.quizId, answers }).subscribe({
      next: (result: QuizEvaluationResultDto) => {
        this.evaluationResult = result;
        this.submitting = false;
      },
      error: () => {
        this.errorMessage = 'Failed to submit answers. Please try again.';
        this.submitting = false;
      }
    });
  }
}
