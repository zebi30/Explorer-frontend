import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model';
import { Problem } from '../model/problem.model';
import { TourExecutionService } from '../tour-execution.service';

@Component({
  selector: 'xp-problem-form',
  templateUrl: './problem-form.component.html',
  styleUrls: ['./problem-form.component.css']
})
export class ProblemFormComponent implements OnChanges {
  @Input() problem: Problem;
  @Input() shouldEdit: boolean = false;
  @Input() selectedTour: Tour | null = null;
  @Input() readOnly: boolean = false;
  @Output() problemUpdated = new EventEmitter<void>();
  user: User | undefined;

  problemForm = new FormGroup({
    tourId: new FormControl<number | null>(null, [Validators.required]),
    category: new FormControl<number | null>(0, [Validators.required]),
    priority: new FormControl<number | null>(0, [Validators.required]),
    description: new FormControl<string | null>('', [Validators.required, Validators.minLength(10)])
  });

  constructor(private service: TourExecutionService, private authService: AuthService) {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
  }

  ngOnChanges(): void {
    if ((this.shouldEdit || this.readOnly) && this.problem) {
      this.problemForm.patchValue({
        tourId: this.problem.tourId,
        category: this.problem.category,
        priority: this.problem.priority,
        description: this.problem.description
      });
    } else {
      this.problemForm.reset();
      this.problemForm.patchValue({
        tourId: this.selectedTour?.id ?? null,
        category: 0,
        priority: 0
      });
    }

    if (this.readOnly) {
      this.problemForm.disable({ emitEvent: false });
    } else {
      this.problemForm.enable({ emitEvent: false });
    }
  }

  onSubmit(): void {
    if (this.readOnly) return;
    if (this.problemForm.valid) {
      const problemData: Problem = {
        tourId: this.problemForm.value.tourId || 0,
        touristId: this.user?.id,
        category: this.problemForm.value.category || 0,
        priority: this.problemForm.value.priority || 0,
        description: this.problemForm.value.description || '',
        reportedAt: new Date()
      };

      if (this.shouldEdit && this.problem) {
        // Edit existing problem
        problemData.id = this.problem.id;
        this.service.updateProblem(problemData).subscribe({
          next: () => {
            this.problemUpdated.emit();
            this.problemForm.reset();
          },
          error: (err) => {
            console.error('Error updating problem:', err);
            alert('Error updating problem!');
          }
        });
      } else {
        // Create new problem
        this.service.createProblem(problemData).subscribe({
          next: () => {
            this.problemUpdated.emit();
            this.problemForm.reset();
          },
          error: (err) => {
            console.error('Error creating problem:', err);
            alert('Error creating problem!');
          }
        });
      }
    } else {
      alert('Please fill in all required fields!');
    }
  }

  onCancel(): void {
    this.problemForm.reset();
    this.problemUpdated.emit();
  }

  getCategoryName(category?: number): string {
    const categories = ['Booking', 'Itinerary', 'Guide', 'Transportation', 'Other'];
    if (category === undefined || category === null) return '-';
    return categories[category] || 'Unknown';
  }

  getPriorityName(priority?: number): string {
    const priorities = ['Low', 'Medium', 'High', 'Critical'];
    if (priority === undefined || priority === null) return '-';
    return priorities[priority] || 'Unknown';
  }

  getResolutionLabel(feedback?: number): string {
    const labels = ['Pending', 'Resolved', 'Not resolved'];
    if (feedback === undefined || feedback === null) return 'Pending';
    return labels[feedback] || 'Pending';
  }
}
