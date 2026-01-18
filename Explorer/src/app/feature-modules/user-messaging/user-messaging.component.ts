import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { UserMessagingService } from './user-messaging.service';
import { Router } from '@angular/router';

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

  constructor(private service: UserMessagingService, private authService: AuthService, private router: Router) { }

  ngOnInit() {
    this.authService.user$.subscribe(user => this.currentUser = user);
    if (this.currentUser) {
      this.currentUserId = this.currentUser.id;
      this.loadFollowedUsers();
    }
  }

  loadFollowedUsers() {
    if (!this.currentUser) return;

    this.service.getFollowing(this.currentUser.id).subscribe({
      next: (users) => {
        this.followedUsers = users;

        this.service.getUnreadChatCounts().subscribe(unreadMap => {

          this.followedUsers.forEach(user => {
            user.unreadCount = unreadMap[user.id] || 0;

            this.service.getConverstation(user.id).subscribe({
              next: (res) => {
                const msgs = res.results;
                if (msgs?.length) {
                  const lastMsg = msgs[msgs.length - 1];
                  user.lastMessage = lastMsg.content;
                  user.lastMessageTime = lastMsg.timestamp;
                } else {
                  user.lastMessage = 'Click to chat...';
                }
              },
              error: () => {
                user.lastMessage = 'Click to chat...';
              }
            });
          });

        });
      },
      error: (err) => console.error('Error loading following list.', err)
    });
  }

  openChat(user: any) {
    this.selectedUser = user;     
    this.service.openChat(user.id);
    this.loadMessages();    
    user.unreadCount = 0;
  }

  loadMessages() {
    if (this.selectedUser) {
      this.service.getConverstation(this.selectedUser.id).subscribe({
        next: (result) => {
          this.messages = result.results;
          this.scrollToBottom();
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

  goToUserProfile(userId: number): void {
    if (!this.currentUser) {
      this.router.navigate(['/stakeholders/user-profile', userId]);
      return;
    }
    if (userId === this.currentUser.id) {
      this.router.navigate(['/profile']); 
    } else {
      this.router.navigate(['/stakeholders/user-profile', userId]);
    }
  }
}
