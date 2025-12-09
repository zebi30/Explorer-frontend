import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { PagedResult, TourProblemMessageDto } from '../model/tour-problem-message.model';
import { ProblemMessagingService } from '../problem-messaging.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { Problem, ProblemResolutionFeedback, ProblemStatus } from '../../tour-execution/model/problem.model';
import { TourExecutionService } from '../../tour-execution/tour-execution.service';

@Component({
  selector: 'app-message-thread',
  templateUrl: './message-thread.component.html',
  styleUrls: ['./message-thread.component.css']
})
export class MessageThreadComponent implements OnInit {
  @Input() problemId: number;
  @Input() problem!: Problem;
  @Input() isTouristOwner: boolean = false;
  @Output() resolutionChanged = new EventEmitter<Problem>();
  messages: TourProblemMessageDto[] = [];
  user: User;
  newMessageContent: string = '';
  resolutionFeedback = ProblemResolutionFeedback;
  showResolutionModal = false;
  resolutionComment = '';
  resolutionError = '';
  isSubmittingResolution = false;

  constructor(
    private service: ProblemMessagingService,
    private authService: AuthService,
    private tourExecutionService: TourExecutionService
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    if (this.problemId) {
      this.loadMessages();
    }
  }

  loadMessages(): void {
    this.service.getMessages(this.problemId).subscribe({
      next: (result: PagedResult<TourProblemMessageDto>) => {
        console.log('API Response:', result);
        this.messages = result.results;
      },
      error: (err) => console.error('Error loading messages', err)
    });
  }

  sendMessage(): void {
    if (!this.newMessageContent.trim()) {
      return;
    }

    const newMessage: TourProblemMessageDto = {
      tourProblemId: this.problemId,
      senderId: this.user.id,
      content: this.newMessageContent
    };

    this.service.sendMessage(newMessage).subscribe({
      next: () => {
        this.newMessageContent = '';
        this.loadMessages(); // Refresh messages after sending
      },
      error: (err) => console.error('Error sending message', err)
    });
  }

  markResolved(): void {
    if (!this.canChangeResolution) return;
    this.submitResolution(this.resolutionFeedback.ResolvedByTourist, '');
  }

  openNotResolvedModal(): void {
    if (!this.canChangeResolution) return;
    this.resolutionComment = '';
    this.resolutionError = '';
    this.showResolutionModal = true;
  }

  cancelResolution(): void {
    this.showResolutionModal = false;
    this.resolutionComment = '';
    this.resolutionError = '';
  }

  confirmNotResolved(): void {
    if (!this.resolutionComment.trim()) {
      this.resolutionError = 'Comment is required when marking as not resolved.';
      return;
    }
    this.submitResolution(this.resolutionFeedback.NotResolvedByTourist, this.resolutionComment.trim());
  }

  private submitResolution(feedback: ProblemResolutionFeedback, comment: string): void {
    if (!this.problemId || !this.canChangeResolution) return;
    this.isSubmittingResolution = true;
    this.resolutionError = '';
    this.tourExecutionService.setProblemResolution(this.problemId, feedback, comment).subscribe({
      next: (updated) => {
        this.problem = { ...updated };
        this.resolutionChanged.emit(this.problem);
        this.showResolutionModal = false;
        this.isSubmittingResolution = false;
      },
      error: (err) => {
        this.resolutionError = err?.error || 'Failed to submit feedback.';
        this.isSubmittingResolution = false;
      }
    });
  }

  get resolutionLabel(): string {
    const feedback = this.problem?.resolutionFeedback;
    if (feedback === this.resolutionFeedback.ResolvedByTourist) return 'Resolved by tourist';
    if (feedback === this.resolutionFeedback.NotResolvedByTourist) return 'Not resolved';
    return 'Pending feedback';
  }

  get canChangeResolution(): boolean {
    if (!this.isTouristOwner || !this.problem) return false;
    return this.problem.status === undefined || this.problem.status === ProblemStatus.Open;
  }
}
