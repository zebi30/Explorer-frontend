import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpResponse
} from '@angular/common/http';
import { EMPTY, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { TokenStorage } from '../auth/jwt/token.service';
import { AuthService } from '../auth/auth.service';
import { NotificationUiService } from '../../shared/notification-ui.service';
import { ApiError } from '../../shared/model/api-error.model';
import { User } from '../auth/model/user.model';
import { JwtHelperService } from '@auth0/angular-jwt';

interface NormalizedError {
  status: number;
  errorCode?: string;
  message?: string;
  details?: string;
  traceId?: string;
}

@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  constructor(
    private tokenStorage: TokenStorage,
    private authService: AuthService,
    private router: Router,
    private notifier: NotificationUiService
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const accessToken = this.tokenStorage.getAccessToken();
    if (accessToken && this.isTokenExpired(accessToken)) {
      this.tokenStorage.clear();
      this.authService.user$.next({ username: '', id: 0, role: '' });
      this.notifier.notifyError(
        this.getFeatureLabel(request),
        'You are not logged in or session expired.',
        'Login and retry.',
        'Login'
      );
      this.logDebug(request, {
        status: 401,
        errorCode: 'AUTH_REQUIRED',
        message: 'Access token expired.',
        details: 'Cleared expired token before request.'
      });
      if (request.method.toUpperCase() === 'GET') {
        return of(new HttpResponse({ status: 401, body: this.getFallbackBody(request) }));
      }
      return EMPTY;
    }
    const user = this.authService.user$.getValue();
    const feature = this.getFeatureLabel(request);
    const requiredRoles = this.getRequiredRoles(request.url);

    if (requiredRoles && !this.hasRequiredRole(user, accessToken, requiredRoles)) {
      const reason = accessToken
        ? "You don't have permission for this."
        : 'You are not logged in or session expired.';
      const action = accessToken
        ? 'Switch accounts or contact support.'
        : 'Login and retry.';
      this.notifier.notifyError(feature, reason, action, accessToken ? 'Back' : 'Login');
      this.logDebug(request, {
        status: accessToken ? 403 : 401,
        errorCode: accessToken ? 'FORBIDDEN' : 'AUTH_REQUIRED',
        message: reason,
        details: action
      });
      if (request.method.toUpperCase() === 'GET') {
        return of(new HttpResponse({ status: 200, body: this.getFallbackBody(request) }));
      }
      return EMPTY;
    }

    const authRequest = accessToken
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`
          }
        })
      : request;

    return next.handle(authRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        const normalized = this.normalizeError(error);
        
        // Don't show notification for expected 404 errors on certain endpoints
        const shouldSuppressNotification = this.shouldSuppressErrorNotification(request, normalized);
        
        if (!shouldSuppressNotification) {
          const { reason, action, actionLabel } = this.mapNotification(normalized);
          this.notifier.notifyError(feature, reason, action, actionLabel);
        }
        
        this.logDebug(request, normalized);

        if (normalized.status === 401 && accessToken) {
          this.tokenStorage.clear();
          this.authService.user$.next({ username: '', id: 0, role: '' });
          this.router.navigate(['/login']);
        }

        if (request.method.toUpperCase() === 'GET') {
          return of(new HttpResponse({ status: normalized.status || 200, body: this.getFallbackBody(request) }));
        }
        return EMPTY;
      })
    );
  }

  private getRequiredRoles(url: string): string[] | null {
    const path = url.toLowerCase();
    if (!path.includes('/api/')) {
      return null;
    }

    if (path.includes('/notifications')) {
      return ['*'];
    }
    if (path.includes('/blogs/public')) {
      return null;
    }
    if (path.includes('/authoring/public-key-points/all')) {
      return null;
    }
    if (path.includes('/authoring/tours/public')) {
      return null;
    }
    if (path.includes('/blog-locations')) {
      return ['*'];
    }
    if (path.includes('/blog') || path.includes('/blogs')) {
      return ['tourist', 'author', 'administrator'];
    }
    if (path.includes('/tourist/')) {
      return ['tourist'];
    }
    if (path.includes('/author/') || path.includes('/authoring/')) {
      return ['author'];
    }
    if (path.includes('/administration/') || path.includes('/admin/')) {
      return ['administrator'];
    }

    return null;
  }

  private hasRequiredRole(user: User, accessToken: string | null, roles: string[]): boolean {
    if (roles.includes('*')) {
      return Boolean(accessToken && user && user.role);
    }
    if (!accessToken || !user || !user.role) {
      return false;
    }
    return roles.includes(user.role);
  }

  private getFeatureLabel(request: HttpRequest<any>): string {
    const url = request.url.toLowerCase();
    const method = request.method.toUpperCase();

    if (url.includes('notifications')) return 'Loading notifications';
    if (url.includes('blog-locations')) return 'Loading blog locations';
    if (url.includes('blogs')) return method === 'GET' ? 'Loading blogs' : 'Updating blog content';
    if (url.includes('author/facilities') || url.includes('administration/facility')) return 'Loading author facilities';
    if (url.includes('authoring/tours') || url.includes('author-tours')) return 'Loading authoring tours';
    if (url.includes('tourist') && url.includes('tours')) return 'Loading tourist tours';
    if (url.includes('payment') || url.includes('order') || url.includes('purchase')) {
      return method === 'POST' ? 'Creating order/payment' : 'Loading payments';
    }

    return 'Processing request';
  }

  private normalizeError(error: HttpErrorResponse): NormalizedError {
    const apiError = this.extractApiError(error);
    return {
      status: error.status || 0,
      errorCode: apiError?.errorCode,
      message: apiError?.message || error.message,
      details: apiError?.details,
      traceId: apiError?.traceId
    };
  }

  private extractApiError(error: HttpErrorResponse): ApiError | null {
    const payload = error.error;
    if (!payload) {
      return null;
    }
    if (typeof payload === 'string') {
      return { message: payload };
    }
    if (typeof payload === 'object') {
      return payload as ApiError;
    }
    return null;
  }

  private mapNotification(error: NormalizedError): { reason: string; action: string; actionLabel?: string } {
    if (error.status === 0) {
      return {
        reason: 'Server unreachable or network issue.',
        action: 'Check your connection and retry.',
        actionLabel: 'Retry'
      };
    }
    if (error.status === 401) {
      return {
        reason: 'You are not logged in or session expired.',
        action: 'Login and retry.',
        actionLabel: 'Login'
      };
    }
    if (error.status === 403) {
      return {
        reason: "You don't have permission for this.",
        action: 'Check your account or contact support.',
        actionLabel: 'Back'
      };
    }
    if (error.status === 400 || error.status === 422) {
      return {
        reason: error.message || error.details || 'Request validation failed.',
        action: 'Review your input and retry.',
        actionLabel: 'Retry'
      };
    }
    if (error.status === 404) {
      return {
        reason: 'Requested resource not found.',
        action: 'Go back and retry.',
        actionLabel: 'Back'
      };
    }
    if (error.status === 409) {
      return {
        reason: 'Conflict detected with current data.',
        action: 'Refresh and retry.',
        actionLabel: 'Retry'
      };
    }
    return {
      reason: 'Server error. Try later.',
      action: 'Retry later or contact support.',
      actionLabel: 'Retry'
    };
  }

  private getFallbackBody(request: HttpRequest<any>): any {
    if (request.method.toUpperCase() !== 'GET') {
      return null;
    }

    const url = request.url.toLowerCase();
    const pageParam = request.params.get('page');
    const pageSizeParam = request.params.get('pageSize');
    const pageNumber = pageParam ? Number(pageParam) : 1;
    const pageSize = pageSizeParam ? Number(pageSizeParam) : 10;
    const hasPagingInUrl = url.includes('page=') || url.includes('pagesize=');

    if (url.includes('comment-reports')) {
      return { items: [], total: 0 };
    }
    if (url.includes('tour-problem-messages')) {
      return { results: [], totalCount: 0 };
    }
    if (url.includes('meetup')) {
      return { results: [], totalCount: 0, pageNumber, pageSize };
    }
    if (url.includes('paged') || hasPagingInUrl || request.params.has('page') || request.params.has('pageSize')) {
      return { results: [], totalCount: 0 };
    }
    if (this.isListEndpoint(url)) {
      return [];
    }

    return null;
  }

  private isListEndpoint(url: string): boolean {
    const listMarkers = [
      '/notifications',
      '/blog-locations',
      '/blogs',
      '/comments',
      '/tours',
      '/facilities',
      '/equipment',
      '/requests',
      '/reviews',
      '/problems',
      '/messages',
      '/posts',
      '/clubs'
    ];

    if (url.match(/\/\d+($|[/?])/)) {
      if (url.includes('/comments') || url.includes('/messages')) {
        return true;
      }
      return false;
    }

    return listMarkers.some(marker => url.includes(marker));
  }

  private shouldSuppressErrorNotification(request: HttpRequest<any>, error: NormalizedError): boolean {
    const url = request.url.toLowerCase();
    
    // Suppress 404 for checking active tour execution (this is expected when no active execution exists)
    if (error.status === 404 && url.includes('/tours/execution/active')) {
      return true;
    }
    
    // Add more cases here if needed
    
    return false;
  }

  private logDebug(request: HttpRequest<any>, error: NormalizedError): void {
    console.error('API error', {
      endpoint: request.url,
      method: request.method,
      status: error.status,
      errorCode: error.errorCode,
      traceId: error.traceId,
      message: error.message,
      details: error.details
    });
  }

  private isTokenExpired(token: string): boolean {
    const helper = new JwtHelperService();
    return helper.isTokenExpired(token);
  }
}
