/** Auth endpoints (04 §1). */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import {
  apiPath,
  type CaptchaResponse,
  type LoginRequest,
  type LoginResponse,
  type MeResponse,
  type TokenResponse,
} from '@contracts';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  captcha(): Observable<CaptchaResponse> {
    return this.api.get(apiPath('authCaptcha'));
  }
  login(body: LoginRequest): Observable<LoginResponse> {
    return this.api.post(apiPath('authLogin'), body);
  }
  refresh(): Observable<TokenResponse> {
    return this.api.post(apiPath('authRefresh'));
  }
  logout(): Observable<null> {
    return this.api.post(apiPath('authLogout'));
  }
  me(): Observable<MeResponse> {
    return this.api.get(apiPath('authMe'));
  }
}

/** Requests that must never carry a bearer token or trigger a refresh loop. */
export const AUTH_PUBLIC_PATHS: readonly string[] = [
  apiPath('authCaptcha'),
  apiPath('authLogin'),
  apiPath('authRefresh'),
];
