import { Component, OnInit } from '@angular/core';
import { QuizDto } from 'src/app/feature-modules/tour-authoring/authoring/quizzes/quiz.model';
import { QuizService } from 'src/app/feature-modules/tour-authoring/quiz.service';

@Component({
  selector: 'xp-tourist-quiz-list',
  templateUrl: './tourist-quiz-list.component.html',
  styleUrls: ['./tourist-quiz-list.component.css'],
})
export class TouristQuizListComponent implements OnInit {
  quizzes: QuizDto[] = [];
  loading = false;
  errorMessage = '';

  constructor(private quizService: QuizService) {}

  ngOnInit(): void {
    this.loadQuizzes();
  }

  loadQuizzes(): void {
    this.loading = true;
    this.errorMessage = '';

    // Fetch quizzes available to tourists from the backend.
    this.quizService.getAllQuizzes().subscribe({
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
}
