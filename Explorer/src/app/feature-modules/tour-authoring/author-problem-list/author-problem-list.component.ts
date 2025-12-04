import { Component, OnInit } from '@angular/core';
import { Problem } from 'src/app/feature-modules/tour-execution/model/problem.model';
import { ActivatedRoute } from '@angular/router';
import { ProblemMessagingService } from 'src/app/feature-modules/problem-messaging/problem-messaging.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { AuthorProblemService } from '../author-problem.service';


@Component({
  selector: 'app-author-problem-list',
  templateUrl: './author-problem-list.component.html',
  styleUrls: ['./author-problem-list.component.css']
})
export class AuthorProblemListComponent implements OnInit {
  tourId: number;
  problems: Problem[] = [];
  selectedProblemId: number | null = null;
  user: User;

  constructor(
    private service: AuthorProblemService, // Use AuthorProblemService
    private route: ActivatedRoute,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    this.route.paramMap.subscribe(params => {
      this.tourId = +params.get('tourId')!;
      if (this.tourId) {
        this.getProblemsForTour();
      }
    });
  }

  getProblemsForTour(): void {
    this.service.getProblemsForAuthor().subscribe({ // Call the new service method
      next: (result: Problem[]) => {
        this.problems = result.filter(p => p.tourId === this.tourId);
      },
      error: (err) => console.error('Error loading author problems', err)
    });
  }

    onSelectProblem(problemId: number): void {

      this.selectedProblemId = problemId;

    }

  

    closeChat(): void {

      this.selectedProblemId = null;

    }

  }

  