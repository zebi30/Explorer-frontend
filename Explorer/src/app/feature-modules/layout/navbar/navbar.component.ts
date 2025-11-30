import { Component, HostListener, OnInit } from '@angular/core';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'xp-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {

  user: User | undefined;
  navbarSolid = true; // Default to solid

  constructor(private authService: AuthService, private router: Router) {}

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.updateNavbarState();
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.updateNavbarState();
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
}
