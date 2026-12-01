/** Auth endpoints (04 §1). */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import {
  apiPath,
  type CaptchaResponse,
  type LoginRequest,
  type LoginResponse,
  type MeResponse,
  type TermsAcceptResult,
  type TokenResponse,
} from '@contracts';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  captcha(): Observable<CaptchaResponse> {
    return this.api.get(apiPath('authCaptcha'));
  }
  // Login, refresh and logout set/rotate/clear the HttpOnly refresh cookie → send credentials.
  login(body: LoginRequest): Observable<LoginResponse> {
    return this.api.post(apiPath('authLogin'), body, { withCredentials: true });
  }
  refresh(): Observable<TokenResponse> {
    return this.api.post(apiPath('authRefresh'), {}, { withCredentials: true });
  }
  logout(): Observable<null> {
    return this.api.post(apiPath('authLogout'), {}, { withCredentials: true });
  }
  me(): Observable<MeResponse> {
    return this.api.get(apiPath('authMe'));
  }
  acceptTerms(): Observable<TermsAcceptResult> {
    return this.api.post(apiPath('authAcceptTerms'), {});
  }
}

/** Requests that must never carry a bearer token or trigger a refresh loop. */
export const AUTH_PUBLIC_PATHS: readonly string[] = [
  apiPath('authCaptcha'),
  apiPath('authLogin'),
  apiPath('authRefresh'),
];
