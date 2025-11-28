import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QuizDto, QuizEvaluationResultDto } from 'src/app/feature-modules/tour-authoring/authoring/quizzes/quiz.model';
import { QuizService } from 'src/app/feature-modules/tour-authoring/quiz.service';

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
  // Track selected option ids per question.
  selectedOptions: Record<number, number[]> = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService
  ) {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.quizId = idParam ? Number(idParam) : null;
  }

  ngOnInit(): void {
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
    this.quizService.getQuizById(id).subscribe({
      next: (quiz: QuizDto) => {
        this.quiz = quiz;
        (quiz.questions || []).forEach(q => {
          if (q.id !== undefined) {
            this.selectedOptions[q.id] = [];
          }
        });
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load quiz.';
        this.loading = false;
      }
    });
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
    if (!this.quiz || this.quizId === null) {
      return;
    }

    const answers = (this.quiz.questions || []).map(q => ({
      questionId: q.id as number,
      selectedOptionIds: this.selectedOptions[q.id as number] || []
    }));

    // Require at least one answer per question to avoid empty submissions.
    const hasEmpty = answers.some(a => !a.selectedOptionIds.length);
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
