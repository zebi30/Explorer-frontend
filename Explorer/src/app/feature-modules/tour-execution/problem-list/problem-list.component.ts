import { Component, OnInit } from '@angular/core';
import { TourExecutionService } from 'src/app/feature-modules/tour-execution/tour-execution.service';
import { Problem } from '../model/problem.model';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'xp-problem-list',
  templateUrl: './problem-list.component.html',
  styleUrls: ['./problem-list.component.scss'],
})
export class ProblemListComponent implements OnInit {
  problems: Problem[] = [];
  selectedProblem!: Problem;
  shouldRenderProblemForm: boolean = false;
  shouldEdit: boolean = false;
  selectedProblemId: number | null = null;
  initialProblemId: number | null = null;

  constructor(private service: TourExecutionService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const problemId = params.get('problemId');
      this.initialProblemId = problemId ? +problemId : null;
    });
    this.getProblems();
  }

  onSelectProblem(problemId: number): void {
    this.selectedProblemId = problemId;
    const found = this.problems.find(p => p.id === problemId);
    if (found) {
      this.selectedProblem = found;
    }
  }

  closeChat(): void {
    this.selectedProblemId = null;
    // leave selectedProblem undefined when chat closed
  }


  getProblems(): void {
    this.service.getProblems().subscribe({
      next: (result) => {
        this.problems = result;
        this.selectInitialProblemIfPresent();
      },
      error: (err) => {
        console.error('Error loading problems:', err);
      }
    });
  }

  private selectInitialProblemIfPresent(): void {
    if (!this.initialProblemId) return;
    const found = this.problems.find(p => p.id === this.initialProblemId);
    if (found) {
      this.selectedProblemId = found.id || null;
      this.selectedProblem = found;
    }
    this.initialProblemId = null; // Only auto-select once per navigation
  }

  deleteProblem(id: number): void {
    if (confirm('Are you sure you want to delete this problem?')) {
      this.service.deleteProblem(id).subscribe({
        next: () => {
          this.getProblems();
        },
        error: (err) => {
          console.error('Error deleting problem:', err);
        }
      });
    }
  }

  onEditClicked(problem: Problem): void {
    this.selectedProblem = problem;
    this.shouldRenderProblemForm = true;
    this.shouldEdit = true;
  }

  onAddClicked(): void {
    this.selectedProblem = {} as Problem;
    this.shouldEdit = false;
    this.shouldRenderProblemForm = true;
  }

  onProblemUpdated(): void {
    this.shouldRenderProblemForm = false;
    this.getProblems();
  }

  onResolutionChange(updated: Problem): void {
    this.problems = this.problems.map(p => p.id === updated.id ? { ...p, ...updated } : p);
    const found = this.problems.find(p => p.id === updated.id);
    if (found) this.selectedProblem = found;
  }

  getCategoryName(category: number): string {
    const categories = ['Booking', 'Itinerary', 'Guide', 'Transportation', 'Other'];
    return categories[category] || 'Unknown';
  }

  getPriorityName(priority: number): string {
    const priorities = ['Low', 'Medium', 'High', 'Critical'];
    return priorities[priority] || 'Unknown';
  }

  getPriorityClass(priority: number): string {
    const classes = ['priority-low', 'priority-medium', 'priority-high', 'priority-critical'];
    return classes[priority] || '';
  }

  getResolutionLabel(feedback?: number): string {
    const labels = ['Pending', 'Resolved', 'Not resolved'];
    if (feedback === undefined || feedback === null) return 'Pending';
    return labels[feedback] || 'Pending';
  }
}
