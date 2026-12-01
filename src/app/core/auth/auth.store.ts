/**
 * Session state (signals). The access token lives in memory only (02 §7.1); the refresh
 * credential is an HttpOnly cookie set by the API on login and rotated on every refresh.
 */
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  type Observable,
} from 'rxjs';
import type { LoginRequest, MeResponse, Role } from '@contracts';
import { AuthApi } from './auth.api';
import { ROLE_HOME } from './role-routes';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly token = signal<string | null>(null);
  private readonly session = signal<MeResponse | null>(null);
  private refreshing$: Observable<string | null> | null = null;

  readonly accessToken = this.token.asReadonly();
  readonly me = this.session.asReadonly();
  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed<Role | null>(() => this.user()?.role ?? null);
  readonly partner = computed(() => this.session()?.partner ?? null);
  readonly sponsors = computed(() => this.session()?.sponsors ?? []);
  readonly isAuthenticated = computed(() => this.token() !== null && this.session() !== null);

  homeRoute(): string {
    const role = this.role();
    return role ? ROLE_HOME[role] : '/login';
  }

  /** Login → keep token in memory → load `/auth/me`. */
  login(body: LoginRequest): Observable<MeResponse> {
    return this.api.login(body).pipe(
      tap((res) => this.token.set(res.accessToken)),
      switchMap(() => this.api.me()),
      tap((me) => this.session.set(me)),
    );
  }

  /** App start: silently restore the session from the refresh credential, if any. */
  restore(): Promise<void> {
    return firstValueFrom(
      this.refreshAccessToken().pipe(
        switchMap((token) => (token ? this.api.me() : of(null))),
        tap((me) => this.session.set(me)),
        map(() => undefined),
        catchError(() => of(undefined)),
      ),
    );
  }

  /** Single in-flight refresh shared by concurrent 401s. Emits the new token or null. */
  refreshAccessToken(): Observable<string | null> {
    this.refreshing$ ??= this.api.refresh().pipe(
      map((res) => res.accessToken),
      tap((t) => this.token.set(t)),
      catchError(() => {
        this.clear();
        return of(null);
      }),
      finalize(() => (this.refreshing$ = null)),
      shareReplay(1),
    );
    return this.refreshing$;
  }

  /** Records Terms and Conditions acceptance and updates the session (gate closes). */
  acceptTerms(): Observable<void> {
    return this.api.acceptTerms().pipe(
      tap(({ termsAcceptedAt }) =>
        this.session.update((s) => (s ? { ...s, user: { ...s.user, termsAcceptedAt } } : s)),
      ),
      map(() => undefined),
    );
  }

  logout(): void {
    this.api
      .logout()
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.clear();
        void this.router.navigateByUrl('/login');
      });
  }

  /** Called when the session cannot be recovered (refresh failed). */
  expire(): void {
    this.clear();
    void this.router.navigate(['/login'], { queryParams: { expired: 1 } });
  }

  private clear(): void {
    this.token.set(null);
    this.session.set(null);
  }
}
