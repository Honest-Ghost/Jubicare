/** Functional interceptors, in order: loading → error mapping → auth/refresh → backend override. */
import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject, InjectionToken } from '@angular/core';
import { catchError, finalize, switchMap, throwError } from 'rxjs';
import { toApiError } from '../api/api-error';
import { AUTH_PUBLIC_PATHS } from '../auth/auth.api';
import { AuthStore } from '../auth/auth.store';
import { APP_CONFIG } from '../config/app-config';
import { LoadingService } from './loading.service';

/**
 * Optional terminal interceptor that answers API calls instead of the network. Provided only by
 * the mock loader in mock builds; the production app never sets it.
 */
export const API_BACKEND_OVERRIDE = new InjectionToken<HttpInterceptorFn>('API_BACKEND_OVERRIDE');

export const backendOverrideInterceptor: HttpInterceptorFn = (req, next) => {
  const override = inject(API_BACKEND_OVERRIDE, { optional: true });
  return override ? override(req, next) : next(req);
};

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.start();
  return next(req).pipe(finalize(() => loading.stop()));
};

/** Maps HttpErrorResponse → ApiError so callers never see raw server text. */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(catchError((e: unknown) => throwError(() => toApiError(e))));

/** Adds the bearer token; on 401 refreshes once and retries, else ends the session. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const base = inject(APP_CONFIG).apiBaseUrl;
  const isApi = req.url.startsWith(base);
  const isPublic = AUTH_PUBLIC_PATHS.some((p) => req.url === `${base}${p}`);
  if (!isApi || isPublic) return next(req);
  const withToken = (token: string | null) =>
    token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(withToken(auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401)
        return throwError(() => error);
      return auth.refreshAccessToken().pipe(
        switchMap((token) => {
          if (!token) {
            auth.expire();
            return throwError(() => error);
          }
          return next(withToken(token));
        }),
      );
    }),
  );
};

export const APP_INTERCEPTORS: HttpInterceptorFn[] = [
  loadingInterceptor,
  errorInterceptor,
  authInterceptor,
  backendOverrideInterceptor,
];
