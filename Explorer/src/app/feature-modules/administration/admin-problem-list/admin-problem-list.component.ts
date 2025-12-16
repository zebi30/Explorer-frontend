import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { AdminProblemService } from '../admin-problem.service';
import { AdminProblem, ProblemCategory, ProblemPriority, ProblemResolutionFeedback, ProblemStatus } from '../model/admin-problem.model';

@Component({
  selector: 'xp-admin-problem-list',
  templateUrl: './admin-problem-list.component.html',
  styleUrls: ['./admin-problem-list.component.css']
})
export class AdminProblemListComponent implements OnInit {
  problems: AdminProblem[] = [];
  loading = false;
  error = '';
  deadlineEditingId: number | null = null;
  deadlineInput = '';
  ProblemStatus = ProblemStatus;
  ProblemResolutionFeedback = ProblemResolutionFeedback;
  showResolvedOnly = false;

  // Sortiranje za prvu tabelu (bez deadlinea)
  currentSortColumnNoDealine: string = '';
  sortDirectionNoDeadline: 'asc' | 'desc' = 'asc';

  // Sortiranje za drugu tabelu (sa deadline)
  currentSortColumnWithDeadline: string = '';
  sortDirectionWithDeadline: 'asc' | 'desc' = 'asc';

  constructor(
    private adminProblemService: AdminProblemService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user: User = this.authService.user$.getValue();
    if (user.role !== 'administrator') {
      this.router.navigate(['/home']);
      return;
    }
    this.loadProblems();
  }

  loadProblems(): void {
    this.loading = true;
    this.error = '';
    this.adminProblemService.getAll().subscribe({
      next: (data) => {
        this.problems = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load problems.';
        this.loading = false;
      }
    });
  }

  
  sortProblemsNoDeadline(column: string): void {
    if (this.currentSortColumnNoDealine === column) {
      this.sortDirectionNoDeadline = this.sortDirectionNoDeadline === 'asc' ? 'desc' : 'asc';
    } else {
      this.currentSortColumnNoDealine = column;
      this.sortDirectionNoDeadline = 'asc';
    }
  }

  
  sortProblemsWithDeadline(column: string): void {
    if (this.currentSortColumnWithDeadline === column) {
      this.sortDirectionWithDeadline = this.sortDirectionWithDeadline === 'asc' ? 'desc' : 'asc';
    } else {
      this.currentSortColumnWithDeadline = column;
      this.sortDirectionWithDeadline = 'asc';
    }
  }

  
  get problemsWithoutDeadline(): AdminProblem[] {
    let filtered = this.problems.filter(p => !p.deadlineAt && p.status === ProblemStatus.Open);
    return this.applySorting(filtered, this.currentSortColumnNoDealine, this.sortDirectionNoDeadline);
  }

  
  get problemsWithDeadline(): AdminProblem[] {
    let filtered = this.problems.filter(p => !!p.deadlineAt && p.status === ProblemStatus.Open);
    return this.applySorting(filtered, this.currentSortColumnWithDeadline, this.sortDirectionWithDeadline);
  }

  
  get problemsFinalized(): AdminProblem[] {
    return this.problems.filter(p => p.status !== ProblemStatus.Open);
  }

  // Pomoćna metoda za sortiranje
  private applySorting(
    items: AdminProblem[],
    sortColumn: string,
    sortDir: 'asc' | 'desc'
  ): AdminProblem[] {
    if (!sortColumn) {
      return items;
    }

    return [...items].sort((a, b) => {
      let valA: any;
      let valB: any;

      if (sortColumn === 'priority') {
        valA = a.priority;
        valB = b.priority;
      } else if (sortColumn === 'reportedAt') {
        valA = new Date(a.reportedAt).getTime();
        valB = new Date(b.reportedAt).getTime();
      } else {
        return 0;
      }

      if (valA < valB) {
        return sortDir === 'asc' ? -1 : 1;
      } else if (valA > valB) {
        return sortDir === 'asc' ? 1 : -1;
      } else {
        return 0;
      }
    });
  }

  startDeadlineEdit(problem: AdminProblem): void {
    this.deadlineEditingId = problem.id;
    this.deadlineInput = this.toInputValue(problem.deadlineAt);
  }

  cancelDeadlineEdit(): void {
    this.deadlineEditingId = null;
    this.deadlineInput = '';
  }

  finalizeProblem(problem: AdminProblem, status: ProblemStatus): void {
    if (problem.status !== ProblemStatus.Open) return;
    this.loading = true;
    this.error = '';
    this.adminProblemService.finalize(problem.id, status).subscribe({
      next: () => {
        this.loadProblems();
      },
      error: (err) => {
        this.error = err?.error || 'Failed to finalize problem.';
        this.loading = false;
      }
    });
  }

  submitDeadline(problem: AdminProblem): void {
    if (!this.deadlineInput) {
      this.error = 'Please choose a deadline.';
      return;
    }
    const deadline = new Date(this.deadlineInput);
    deadline.setHours(12, 0, 0, 0);
    if (deadline <= new Date()) {
      this.error = 'Deadline must be in the future.';
      return;
    }
    this.loading = true;
    this.adminProblemService.setDeadline(problem.id, deadline).subscribe({
      next: () => {
        this.deadlineEditingId = null;
        this.deadlineInput = '';
        this.loadProblems();
      },
      error: (err) => {
        this.error = err?.error || 'Failed to set deadline.';
        this.loading = false;
      }
    });
  }

  isOverdue(problem: AdminProblem): boolean {
    return problem.isOverdue;
  }

  isUnresolvedAndOlderThanFiveDays(problem: AdminProblem): boolean {
    if (problem.status !== ProblemStatus.Open) {
      return false;
    }
    const reportedDate = new Date(problem.reportedAt);
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
    return reportedDate <= fiveDaysAgo;
  }

  getCategoryLabel(category: ProblemCategory): string {
    const labels = ['Technical', 'Route', 'Safety', 'Other'];
    return labels[category] || 'Unknown';
  }

  getPriorityLabel(priority: ProblemPriority): string {
    const labels = ['Low', 'Medium', 'High', 'Critical'];
    return labels[priority] || 'Unknown';
  }

  getStatusLabel(status: ProblemStatus): string {
    const labels = ['Open', 'Closed', 'Penalized'];
    return labels[status] || 'Unknown';
  }

  getResolutionLabel(feedback?: ProblemResolutionFeedback): string {
    const labels = ['Pending', 'Resolved', 'Not resolved'];
    if (feedback === undefined || feedback === null) return 'Pending';
    return labels[feedback] || 'Pending';
  }

  getPriorityClass(priority: ProblemPriority): string {
    const classes = ['badge-low', 'badge-medium', 'badge-high', 'badge-critical'];
    return classes[priority] || '';
  }

  getStatusClass(status: ProblemStatus): string {
    const classes = ['status-open', 'status-closed', 'status-penalized'];
    return classes[status] || '';
  }

  showDescription(description: string): void {
    alert(description);
  }

  get overdueCount(): number {
    return this.problems.filter(p => p.isOverdue).length;
  }

  private toInputValue(date?: string | null): string {
    if (!date) return '';
    const d = new Date(date);
    const iso = d.toISOString();
    return iso.slice(0, 10);
  }

  toggleResolvedView(): void {
    this.showResolvedOnly = !this.showResolvedOnly;
  }
}