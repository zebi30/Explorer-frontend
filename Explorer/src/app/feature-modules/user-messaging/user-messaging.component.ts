import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { UserMessagingService } from './user-messaging.service';

@Component({
  selector: 'xp-user-messaging',
  templateUrl: './user-messaging.component.html',
  styleUrls: ['./user-messaging.component.css']
})
export class UserMessagingComponent implements OnInit{
  followedUsers: any[] = [];
  currentUser: User | null = null;
  messages: any[] = [];
  newMessageContent: string = '';
  currentUserId: number = 0;
  selectedUser: any = null;
  unreadCount: number = 0;

  constructor(private service: UserMessagingService, private authService: AuthService) { }

  ngOnInit() {
    this.authService.user$.subscribe(user => this.currentUser = user);
    if (this.currentUser) {
      this.currentUserId = this.currentUser.id;
      this.loadFollowedUsers();
    }
  }

  loadFollowedUsers() {
    if (this.currentUser && this.currentUser.id) {
      this.service.getFollowing(this.currentUser.id).subscribe({
        next: (res) => {
          this.followedUsers = res;
        },
        error: (err) => {
          console.error('Error loading following list.', err);
        }
      });
    }
  }

  openChat(user: any) {
    this.selectedUser = user;     
    this.loadMessages();    
  }

  loadMessages() {
    if (this.selectedUser) {
      this.service.getConverstation(this.selectedUser.id).subscribe({
        next: (result) => {
          this.messages = result.results;
        },
        error: (err) => console.error("Error loading user messages.", err)
      });
    }
  }

  sendMessage() {
    if (!this.newMessageContent.trim() || !this.selectedUser) return;

    const messageDto = {
        receiverId: this.selectedUser.id,
        content: this.newMessageContent,
        timestamp: new Date().toISOString()
      };

    this.service.sendMessage(messageDto).subscribe({
        next: (res) => {
          this.messages.push(res); 
          this.newMessageContent = '';
          this.scrollToBottom();
        },
        error: (err) => console.error("Error when sending message.", err)
      }); 
  }

  scrollToBottom() {
    setTimeout(() => {
      const msgContainer = document.querySelector('.messages');
      if (msgContainer) {
        msgContainer.scrollTop = msgContainer.scrollHeight;
      }
    });
  }
}
