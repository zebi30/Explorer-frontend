import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ErrorHandlingService } from './error-handling.service';

@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private errorHandling: ErrorHandlingService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        const apiError = this.errorHandling.normalizeError(error);
        const context = this.errorHandling.getContextForRequest(request);
        let handled = false;

        if (apiError.code === 'INVALID_CREDENTIALS') {
          handled = this.errorHandling.applyUnauthorized(context, apiError.message || '');
        } else if (apiError.errors && apiError.errors.length) {
          handled = this.errorHandling.applyFieldErrors(context, apiError.errors);
        }

        if (!handled && apiError.message) {
          this.errorHandling.openSnackBar(apiError.message);
        }

        return throwError(() => error);
      })
    );
  }
}
