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

  }

  loadMessages() {

  }

  sendMessage() {
    if (!this.newMessageContent.trim()) return;

    const newMsg = {
      content: this.newMessageContent,
      senderId: this.currentUserId,
      timestamp: new Date()
    };

    this.messages.push(newMsg);
    this.newMessageContent = ''; 
  }
}
