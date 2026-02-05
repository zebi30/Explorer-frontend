import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TourExecutionService } from 'src/app/feature-modules/tour-execution/tour-execution.service';
import { MarketplaceService } from 'src/app/feature-modules/marketplace/marketplace.service';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';
import { TourExecutionResultDto } from '../model/tour-execution.model';
import { Problem } from '../model/problem.model';
import { environment } from 'src/env/environment';

@Component({
  selector: 'xp-problem-list',
  templateUrl: './problem-list.component.html',
  styleUrls: ['./problem-list.component.scss'],
})
export class ProblemListComponent implements OnInit {
  problems: Problem[] = [];
  pagedProblems: Problem[] = [];
  problemPageSize = 10;
  problemCurrentPage = 1;
  problemTotalPages = 1;
  tours: Tour[] = [];
  filteredTours: Tour[] = [];
  pagedTours: Tour[] = [];
  currentPage = 1;
  readonly pageSize = 3;
  totalPages = 1;
  searchText = '';
  loadingTours = false;
  selectedProblem!: Problem;
  selectedTour: Tour | null = null;
  shouldRenderProblemForm: boolean = false;
  shouldEdit: boolean = false;
  isViewOnly = false;
  selectedProblemId: number | null = null;
  initialProblemId: number | null = null;
  private readonly fallbackImages = [
    'assets/tours/Veneciji.jfif',
    'assets/tours/Indija.jfif',
    'assets/tours/Crkva.jpg'
  ];
  constructor(
    private service: TourExecutionService,
    private marketplaceService: MarketplaceService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const problemId = params.get('problemId');
      this.initialProblemId = problemId ? +problemId : null;
    });
    this.getProblems();
    this.loadExecutedTours();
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
        this.problems = (result || []).sort((a, b) => {
          const aTime = new Date(a.reportedAt).getTime();
          const bTime = new Date(b.reportedAt).getTime();
          return bTime - aTime;
        });
        this.problemCurrentPage = 1;
        this.updatePagedProblems();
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
    this.selectedTour = this.tours.find(tour => tour.id === problem.tourId) || null;
  }

  onViewClicked(problem: Problem): void {
    this.selectedProblem = problem;
    this.selectedTour = this.tours.find(tour => tour.id === problem.tourId) || null;
    this.shouldEdit = false;
    this.isViewOnly = true;
    this.shouldRenderProblemForm = true;
  }

  onAddClicked(): void {
    this.selectedProblem = {} as Problem;
    this.shouldEdit = false;
    this.selectedTour = null;
    this.isViewOnly = false;
    this.shouldRenderProblemForm = true;
  }

  onProblemUpdated(): void {
    this.shouldRenderProblemForm = false;
    this.selectedTour = null;
    this.isViewOnly = false;
    this.getProblems();
  }

  updatePagedProblems(): void {
    const total = this.problems.length;
    this.problemTotalPages = Math.max(1, Math.ceil(total / this.problemPageSize));
    if (this.problemCurrentPage > this.problemTotalPages) {
      this.problemCurrentPage = this.problemTotalPages;
    }
    const start = (this.problemCurrentPage - 1) * this.problemPageSize;
    this.pagedProblems = this.problems.slice(start, start + this.problemPageSize);
  }

  nextProblemPage(): void {
    if (this.problemCurrentPage >= this.problemTotalPages) return;
    this.problemCurrentPage += 1;
    this.updatePagedProblems();
  }

  prevProblemPage(): void {
    if (this.problemCurrentPage <= 1) return;
    this.problemCurrentPage -= 1;
    this.updatePagedProblems();
  }

  closeProblemForm(): void {
    this.shouldRenderProblemForm = false;
    this.selectedTour = null;
    this.shouldEdit = false;
    this.isViewOnly = false;
  }

  onResolutionChange(updated: Problem): void {
    this.problems = this.problems.map(p => p.id === updated.id ? { ...p, ...updated } : p);
    this.updatePagedProblems();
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

  getTourNameById(tourId: number): string {
    const found = this.tours.find(tour => tour.id === tourId);
    return found?.name || `Tour #${tourId}`;
  }

  loadExecutedTours(): void {
    this.loadingTours = true;
    forkJoin({
      executions: this.service.getExecutions(),
      purchased: this.marketplaceService.getPurchasedTours()
    }).subscribe({
      next: ({ executions, purchased }) => {
        const completedExecutions = (executions || []).filter(
          (ex: TourExecutionResultDto) => ex.status === 'completed'
        );
        const latestByTourId = new Map<number, number>();
        completedExecutions.forEach(ex => {
          const timestamp = new Date(ex.lastActivity).getTime();
          const existing = latestByTourId.get(ex.tourId);
          if (!existing || timestamp > existing) {
            latestByTourId.set(ex.tourId, timestamp);
          }
        });
        const completedIds = new Set(latestByTourId.keys());
        this.tours = (purchased || [])
          .filter(t => t.id && completedIds.has(t.id))
          .sort((a, b) => {
            const aTime = a.id ? latestByTourId.get(a.id) || 0 : 0;
            const bTime = b.id ? latestByTourId.get(b.id) || 0 : 0;
            return bTime - aTime;
          });
        this.applyFilters();
      },
      error: (err) => {
        console.error('Error loading executed tours:', err);
        this.tours = [];
        this.filteredTours = [];
      },
      complete: () => {
        this.loadingTours = false;
      }
    });
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value || '';
    this.searchText = value;
    this.applyFilters();
  }

  applyFilters(): void {
    const term = this.searchText.trim().toLowerCase();
    let filtered = [...this.tours];

    if (term) {
      filtered = filtered.filter((tour) => {
        const haystack = [
          tour.name,
          tour.description,
          ...(tour.tags || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(term);
      });
    }

    this.filteredTours = filtered;
    this.currentPage = 1;
    this.updatePagedTours();
  }

  getTourImage(tour: Tour, index: number): string {
    if (tour.coverImage) {
      if (tour.coverImage.startsWith('http')) {
        return tour.coverImage;
      }
      return environment.apiRoot.replace(/\/$/, '') + tour.coverImage;
    }

    const imageUrl =
      (tour as unknown as { imageUrl?: string }).imageUrl ||
      (tour as unknown as { thumbnailUrl?: string }).thumbnailUrl ||
      (tour as unknown as { coverImageUrl?: string }).coverImageUrl;

    if (imageUrl) {
      return imageUrl;
    }

    return this.fallbackImages[index % this.fallbackImages.length];
  }

  trackByTourId(index: number, tour: Tour): number | undefined {
    return tour.id ?? index;
  }

  openProblemForm(tour: Tour): void {
    this.selectedProblem = {} as Problem;
    this.selectedTour = tour;
    this.shouldEdit = false;
    this.isViewOnly = false;
    this.shouldRenderProblemForm = true;
  }

  updatePagedTours(): void {
    const total = this.filteredTours.length;
    const windowCount = total <= this.pageSize ? 1 : total - this.pageSize + 1;
    this.totalPages = Math.max(1, windowCount);
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }
    const start = this.currentPage - 1;
    this.pagedTours = this.filteredTours.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.updatePagedTours();
  }

  nextPage(): void {
    this.goToPage(this.currentPage + 1);
  }

  prevPage(): void {
    this.goToPage(this.currentPage - 1);
  }
}
