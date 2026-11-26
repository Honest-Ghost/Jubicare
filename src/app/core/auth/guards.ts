/** Route guards (UX only — the server enforces RBAC, 02 §7.1). */
import { inject } from '@angular/core';
import { Router, type CanActivateFn, type CanMatchFn } from '@angular/router';
import type { Role } from '@contracts';
import { AuthStore } from './auth.store';

/** Requires a session; otherwise sends to /login with a return URL. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  return (
    auth.isAuthenticated() ||
    inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};

/** Requires one of the roles; otherwise shows the 403 page. */
export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const role = inject(AuthStore).role();
    return (role !== null && roles.includes(role)) || inject(Router).createUrlTree(['/403']);
  };
}

/** Lazy areas match only for their roles (prevents loading another role's bundle). */
export function roleMatch(...roles: Role[]): CanMatchFn {
  return () => {
    const role = inject(AuthStore).role();
    return role !== null && roles.includes(role);
  };
}

/** Logged-in users skip the login page. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return !auth.isAuthenticated() || inject(Router).createUrlTree([auth.homeRoute()]);
};
