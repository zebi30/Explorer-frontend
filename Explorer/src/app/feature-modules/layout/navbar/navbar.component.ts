import { Component, HostListener, OnInit } from '@angular/core';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter } from 'rxjs';
import { ShoppingCartService } from '../../marketplace/shopping-cart.service';
import { UserMessagingService } from '../../user-messaging/user-messaging.service';

@Component({
  selector: 'xp-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {

  user: User | undefined;
  navbarSolid = true; // Default to solid
  cartItemCount = 0;
  unreadCount = 0;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cartService: ShoppingCartService,
    private messagingService : UserMessagingService
  ) {}

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.updateNavbarState();
  }

  ngOnInit(): void {
    this.authService.user$.pipe(
      distinctUntilChanged((prev, next) => prev?.role === next?.role)
    ).subscribe(user => {
      this.user = user;

    });

    this.cartService.cart$.subscribe(cart => {
      this.cartItemCount = cart?.items?.length || 0;
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.updateNavbarState();
    });

    this.messagingService.unreadChatCount$.subscribe(count => {
      this.unreadCount = count;
    });

    // Initial check
    this.updateNavbarState();
  }

  private updateNavbarState(): void {
    const isHomePage = this.router.url === '/home' || this.router.url === '/';
    const isScrolled = window.scrollY > 0;
    this.navbarSolid = !isHomePage || isScrolled;
  }

  onLogout(): void {
    this.authService.logout();
  }

  toggleChat(): void {
    this.messagingService.toggleChat();
  }
}
