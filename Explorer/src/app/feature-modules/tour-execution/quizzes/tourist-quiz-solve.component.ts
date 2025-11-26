import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'xp-tourist-quiz-solve',
  templateUrl: './tourist-quiz-solve.component.html',
  styleUrls: ['./tourist-quiz-solve.component.css'],
})
export class TouristQuizSolveComponent {
  quizId: number | null;

  constructor(route: ActivatedRoute) {
    const idParam = route.snapshot.paramMap.get('id');
    this.quizId = idParam ? Number(idParam) : null;
  }
}
