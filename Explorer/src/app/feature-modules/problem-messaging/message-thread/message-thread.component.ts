import { Component, Input, OnInit } from '@angular/core';
import { PagedResult, TourProblemMessageDto } from '../model/tour-problem-message.model';
import { ProblemMessagingService } from '../problem-messaging.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';

@Component({
  selector: 'app-message-thread',
  templateUrl: './message-thread.component.html',
  styleUrls: ['./message-thread.component.css']
})
export class MessageThreadComponent implements OnInit {
  @Input() problemId: number;
  messages: TourProblemMessageDto[] = [];
  user: User;
  newMessageContent: string = '';

  constructor(
    private service: ProblemMessagingService,
    private authService: AuthService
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
}