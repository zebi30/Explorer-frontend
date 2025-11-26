import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { ACCESS_TOKEN } from '../../../shared/constants';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  constructor() {}

  intercept(
    request: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    // Skip attaching the token if none is stored or if we are calling auth endpoints
    const accessToken = localStorage.getItem(ACCESS_TOKEN);
    const url = request.url.toLowerCase();
    const isAuthCall =
      url.endsWith('/users/login') ||
      url.endsWith('/users') ||
      url.endsWith('/users/');
    if (!accessToken || isAuthCall) {
      return next.handle(request);
    }

    const accessTokenRequest = request.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return next.handle(accessTokenRequest);
  }
}
