import {
    HttpContextToken,
    HttpErrorResponse,
    HttpInterceptorFn,
    HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

const RETRY_AFTER_REFRESH = new HttpContextToken<boolean>(() => false);
const REFRESH_BUFFER_MS = 2 * 60 * 1000;

function isAuthEndpoint(url: string): boolean {
    return url.includes('/login') || url.includes('/refresh') || url.includes('/logout');
}

function withAccessToken(req: HttpRequest<unknown>): HttpRequest<unknown> {
    const authToken = localStorage.getItem('access_token');
    return authToken ? req.clone({ setHeaders: { Authorization: `Bearer ${authToken}` } }) : req;
}

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);

    if (isAuthEndpoint(req.url)) {
        return next(req);
    }

    const refreshAndSend = (request: HttpRequest<unknown>) =>
        authService.refreshTokens().pipe(
            catchError((refreshErr) => {
                if (!authService.isLoggingOut()) {
                    authService.logout();
                }
                return throwError(() => refreshErr);
            }),
            switchMap(() =>
                next(
                    withAccessToken(
                        request.clone({
                            context: request.context.set(RETRY_AFTER_REFRESH, true),
                        }),
                    ),
                ),
            ),
        );

    const didPreemptiveRefresh =
        authService.isLoggedIn() &&
        !authService.isLoggingOut() &&
        authService.isAccessTokenExpiringSoon(REFRESH_BUFFER_MS);

    const request$ = didPreemptiveRefresh ? refreshAndSend(req) : next(withAccessToken(req));

    return request$.pipe(
        catchError((err: HttpErrorResponse) => {
            const alreadyRetried = didPreemptiveRefresh || req.context.get(RETRY_AFTER_REFRESH);

            if (err.status !== 401 || authService.isLoggingOut() || alreadyRetried) {
                if (err.status === 401 && !authService.isLoggingOut() && alreadyRetried) {
                    authService.logout();
                }
                return throwError(() => err);
            }

            return refreshAndSend(req);
        }),
    );
};
