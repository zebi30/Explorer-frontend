import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { TokenStorage } from './jwt/token.service';
import { TouristPreferencesApiService } from 'src/app/shared/tourist-preferences-api.service';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';

@Injectable({
  providedIn: 'root'
})
export class OnboardingGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private tokenStorage: TokenStorage,
    private preferencesApi: TouristPreferencesApiService,
    private notifier: NotificationUiService,
    private router: Router
  ) {}

  canActivate(): Observable<boolean | UrlTree> | boolean | UrlTree {
    const token = this.tokenStorage.getAccessToken();
    if (!token) {
      return this.router.createUrlTree(['/login']);
    }

    if (!this.authService.user$.getValue().username) {
      this.authService.checkIfUserExists();
    }

    const user = this.authService.user$.getValue();
    if (!user || (user.role || '').toLowerCase() !== 'tourist') {
      return this.router.createUrlTree(['/home']);
    }

    return this.preferencesApi.getMyPreferences().pipe(
      map(preferences => {
        if (preferences) {
          return this.router.createUrlTree(['/home']);
        }
        return true;
      }),
      catchError(error => {
        if (error?.status === 404) {
          return of(true);
        }
        if (error?.status === 401 || error?.status === 403) {
          return of(this.router.createUrlTree(['/login']));
        }
        this.notifier.handleHttpError(error);
        return of(true);
      })
    );
  }
}
