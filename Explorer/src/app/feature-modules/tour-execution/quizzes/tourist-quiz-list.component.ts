import { Component } from '@angular/core';

@Component({
  selector: 'xp-tourist-quiz-list',
  templateUrl: './tourist-quiz-list.component.html',
  styleUrls: ['./tourist-quiz-list.component.css'],
})
export class TouristQuizListComponent {
  quizzes = [
    { id: 1, title: 'Sample quiz', description: 'Placeholder quiz until API wiring is done.' },
  ];
}
