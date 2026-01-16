import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { QuizCreateDto, QuizDto, QuizOptionDto, QuizQuestionDto } from 'src/app/feature-modules/tour-authoring/authoring/quizzes/quiz.model';
import { QuizService } from 'src/app/feature-modules/tour-authoring/quiz.service';
import { Router } from '@angular/router';

@Component({
  selector: 'xp-tourist-quiz-list',
  templateUrl: './tourist-quiz-list.component.html',
  styleUrls: ['./tourist-quiz-list.component.scss'],
})
export class TouristQuizListComponent implements OnInit {
  quizzes: QuizDto[] = [];
  loading = false;
  errorMessage = '';
  userRole = '';
  isAuthor = false;
  showAddForm = false;
  createQuizForm: FormGroup;
  questions: QuizQuestionDto[] = [];
  editingQuizId: number | null = null;
  formError = '';
  confirmDeleteId: number | null = null;
  removeAnimationFlag = 0;
  private localKey = -1;

  constructor(
    private quizService: QuizService,
    private authService: AuthService,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.createQuizForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(120)]],
      description: ['', [Validators.maxLength(500)]],
    });
  }

  ngOnInit(): void {
    this.userRole = this.authService.user$.getValue().role || '';
    this.isAuthor = this.isAuthorRole(this.userRole);
    this.loadQuizzes();
  }

  loadQuizzes(): void {
    this.loading = true;
    this.errorMessage = '';

    const request$ = this.isAuthor ? this.quizService.getOwnedQuizzes() : this.quizService.getAllQuizzes();

    // Fetch quizzes for the current user role.
    request$.subscribe({
      next: (quizzes: QuizDto[]) => {
        this.quizzes = quizzes || [];
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load quizzes. Please try again later.';
        this.loading = false;
      },
    });
  }

  toggleAddForm(): void {
    if (!this.isAuthor) return;
    if (this.showAddForm) {
      this.resetFormState();
      return;
    }
    this.showAddForm = true;
    if (!this.questions.length) {
      this.addQuestion();
    }
  }

  addQuiz(): void {
    if (!this.isAuthor || this.createQuizForm.invalid) return;
    const payload = this.buildPayload();
    if (!payload) return;
    this.loading = true;
    const action$ = this.editingQuizId
      ? this.quizService.updateQuiz(this.editingQuizId, payload)
      : this.quizService.createQuiz(payload);

    action$.subscribe({
      next: () => {
        this.resetFormState();
        this.loadQuizzes();
      },
      error: () => {
        this.errorMessage = this.editingQuizId ? 'Failed to update quiz.' : 'Failed to add quiz.';
        this.loading = false;
      }
    });
  }

  startEdit(quiz: QuizDto): void {
    if (!this.isAuthor || !quiz) return;
    this.editingQuizId = quiz.id ?? null;
    this.showAddForm = true;
    this.createQuizForm.patchValue({
      title: quiz.title,
      description: quiz.description || ''
    });
    this.questions = (quiz.questions || []).map(q => this.buildQuestion(q));
    if (!this.questions.length) {
      this.addQuestion();
    }
  }

  markForDelete(quiz: QuizDto): void {
    this.confirmDeleteId = quiz.id ?? null;
  }

  previewQuiz(quiz: QuizDto): void {
    if (!quiz.id) return;
    this.router.navigate(['/quizzes', quiz.id, 'solve'], {
      queryParams: { preview: true },
      state: { quiz }
    });
  }

  cancelDelete(): void {
    this.confirmDeleteId = null;
  }

  deleteQuiz(quiz: QuizDto): void {
    if (!this.isAuthor || !quiz.id) return;
    this.loading = true;
    this.quizService.deleteQuiz(quiz.id).subscribe({
      next: () => {
        this.confirmDeleteId = null;
        this.loadQuizzes();
      },
      error: () => {
        this.errorMessage = 'Failed to delete quiz.';
        this.loading = false;
      }
    });
  }

  addQuestion(): void {
    this.questions.push(this.buildQuestion());
  }

  removeQuestion(index: number): void {
    this.questions.splice(index, 1);
    this.bumpChangeDetector();
  }

  addOption(questionIndex: number): void {
    this.questions[questionIndex].options.push(this.buildOption());
    this.bumpChangeDetector();
  }

  removeOption(questionIndex: number, optionIndex: number): void {
    this.questions[questionIndex].options.splice(optionIndex, 1);
    this.bumpChangeDetector();
  }

  toggleMultiple(questionIndex: number, allowsMultiple: boolean): void {
    const question = this.questions[questionIndex];
    question.allowsMultipleAnswers = allowsMultiple;
    if (!allowsMultiple) {
      // Ensure only one correct when switching to single-select.
      let marked = false;
      question.options = question.options.map(opt => {
        if (opt.isCorrect && !marked) {
          marked = true;
          return opt;
        }
        return { ...opt, isCorrect: false };
      });
    }
  }

  setCorrectOption(questionIndex: number, optionIndex: number): void {
    const question = this.questions[questionIndex];
    if (question.allowsMultipleAnswers) {
      question.options[optionIndex].isCorrect = !question.options[optionIndex].isCorrect;
    } else {
      question.options = question.options.map((opt, idx) => ({
        ...opt,
        isCorrect: idx === optionIndex
      }));
    }
  }

  private buildPayload(): QuizCreateDto | null {
    this.formError = '';
    const payload: QuizCreateDto = {
      title: this.createQuizForm.value.title,
      description: this.createQuizForm.value.description,
      questions: this.questions.map(q => ({
        id: q.id,
        text: q.text,
        allowsMultipleAnswers: q.allowsMultipleAnswers,
        options: q.options.map(o => ({
          id: o.id,
          text: o.text,
          isCorrect: !!o.isCorrect,
          feedback: o.feedback || ''
        }))
      }))
    };

    // Basic validation for questions/options.
    if (!payload.questions.length) {
      this.formError = 'Add at least one question.';
      return null;
    }
    const invalidQuestion = payload.questions.find(
      q => !q.text || q.options.length < 2 || !q.options.some(o => o.isCorrect) || q.options.some(o => !o.text)
    );
    if (invalidQuestion) {
      this.formError = 'Each question needs text, at least two options, and one correct answer.';
      return null;
    }
    return payload;
  }

  private resetFormState(): void {
    this.showAddForm = false;
    this.editingQuizId = null;
    this.formError = '';
    this.createQuizForm.reset();
    this.questions = [];
    this.loading = false;
  }

  private isAuthorRole(role: string): boolean {
    const normalized = (role || '').toString().toLowerCase();
    return normalized === 'author' || normalized === '1';
  }

  // Force Angular to re-render tracked items after structural edits
  trackByQuestion = (_: number, item: QuizQuestionDto | any) => item.id ?? item.localKey ?? `${this.removeAnimationFlag}`;
  trackByOption = (_: number, item: QuizOptionDto | any) => item.id ?? item.localKey ?? `${this.removeAnimationFlag}`;
  private bumpChangeDetector(): void {
    this.removeAnimationFlag++;
  }

  private buildQuestion(seed?: QuizQuestionDto): QuizQuestionDto {
    const localKey = this.localKey--;
    const options = seed?.options?.length
      ? seed.options.map(o => this.buildOption(o))
      : [this.buildOption({ isCorrect: true, text: '' }), this.buildOption()];
    return {
      id: seed?.id,
      text: seed?.text || '',
      allowsMultipleAnswers: seed?.allowsMultipleAnswers || false,
      options,
      ...(seed as any),
      localKey
    };
  }

  private buildOption(seed?: Partial<QuizOptionDto>): QuizOptionDto {
    const localKey = this.localKey--;
    return {
      id: seed?.id,
      text: seed?.text || '',
      isCorrect: !!seed?.isCorrect,
      feedback: seed?.feedback || '',
      ...(seed as any),
      localKey
    };
  }
}
