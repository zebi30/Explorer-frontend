import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { UserMessagingService } from './user-messaging.service';
import { Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders/stakeholders.service';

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
  view: 'chats' | 'requests' = 'chats';
  requestUsers: any[] = [];
  isRequestMode: boolean = false;
  requestCount: number = 0;

  constructor(private service: UserMessagingService, private authService: AuthService, private router: Router, private stakeholdersService: StakeholdersService) { }

  ngOnInit() {
    this.authService.user$.subscribe(user => this.currentUser = user);
    if (this.currentUser) {
      this.currentUserId = this.currentUser.id;
      this.loadFollowedUsers();
      this.loadRequests();
    }

    this.service.selectedUser$.subscribe(user => {
      if (!user) return;

      this.selectedUser = user;
      this.view = 'chats';
      this.loadMessages();
    });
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

  loadRequests() {
    const userId = this.currentUser?.id;
    if (!userId) return;

    this.service.getFollowing(userId).subscribe(following => {
      this.followedUsers = following;
      
      this.service.getFollowers(userId).subscribe({
        next: (followers: any[]) => {
          const followedIds = this.followedUsers.map(u => u.id);
          this.requestUsers = followers.filter((f: any) => !followedIds.includes(f.id));
          this.requestCount = this.requestUsers.length;
        },
        error: (err) => console.error('Error loading requests:', err)
      });
    });
  }

  openChat(user: any) {
    this.selectedUser = user;     

    this.isRequestMode = (this.view === 'requests');

    this.service.openChat(user);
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

  acceptRequest() {
    if (!this.selectedUser) return;
    this.stakeholdersService.follow(this.selectedUser.id).subscribe({
        next: () => {
          this.isRequestMode = false;
          this.view = 'chats';
          this.loadFollowedUsers();
          this.loadRequests();
          console.log('User followed successfully.');
        },
        error: (err) => console.error('Error following user:', err)
    }); 
  }

  declineRequest() {
    this.selectedUser = null;
  }
}
