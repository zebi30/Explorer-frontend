import { Component, OnInit } from '@angular/core';
import { AuthService } from './infrastructure/auth/auth.service';
import 'leaflet-routing-machine';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { UserMessagingService } from './feature-modules/user-messaging/user-messaging.service';
import { AchievementsPollingService } from './shared/achievements-polling.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'Explorer';
  isHomePage = false;
  isChatVisible = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private messagingService : UserMessagingService
    , private achievementsPolling: AchievementsPollingService
  ) {}


ngOnInit(): void {
  this.checkIfUserExists();
  this.authService.user$.subscribe(user => {
    if (user && user.id !== 0) {
      this.messagingService.startUnreadPolling();
        this.achievementsPolling.start(user.id);
    }
      if (user && user.id === 0) {
        this.achievementsPolling.stop();
      }
  });

  this.router.events.pipe(
    filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isHomePage = event.urlAfterRedirects === '/home' || event.urlAfterRedirects === '/';

      if (this.isChatVisible) {
        this.messagingService.toggleChat();
      }
    });
    
    this.messagingService.chatVisible$.subscribe(visible => {
      this.isChatVisible = visible;
    });
  }

  toggleChat(): void {
    this.messagingService.toggleChat();
  }
  
  private checkIfUserExists(): void {
    this.authService.checkIfUserExists();
  }
}
