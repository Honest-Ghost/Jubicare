/** Top-level routes: auth shell, admin area, field area (lazy per role), errors (02 §4). */
import { inject } from '@angular/core';
import { Router, type Routes, type UrlMatcher } from '@angular/router';
import { environment } from '../environments/environment';
import { authGuard, guestGuard, roleGuard, roleMatch } from '@core/auth/guards';
import { AuthStore } from '@core/auth/auth.store';

const FIELD_ROLES = ['COUNSELLOR', 'DOCTOR', 'PHARMACIST'] as const;

/** Matches any URL inside a role area the current user may not enter → 403 page (02 §7.1). */
const otherRoleArea: UrlMatcher = (segments) =>
  [
    'admin',
    'counsellor',
    'doctor',
    'pharmacist',
    'home',
    'profile',
    'attendance',
    'master-sync',
  ].includes(segments[0]?.path ?? '')
    ? { consumed: segments }
    : null;

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    children: [],
    canActivate: [
      () =>
        inject(Router).createUrlTree([
          inject(AuthStore).isAuthenticated() ? inject(AuthStore).homeRoute() : '/login',
        ]),
    ],
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./layouts/auth-shell.component').then((m) => m.AuthShellComponent),
    children: [
      {
        path: '',
        title: 'Sign in · Jubicare',
        loadComponent: () =>
          import('./features/auth/login.component').then((m) => m.LoginComponent),
      },
    ],
  },
  {
    path: 'admin',
    canMatch: [roleMatch('ADMIN')],
    canActivate: [authGuard, roleGuard('ADMIN')],
    loadComponent: () =>
      import('./layouts/admin-shell.component').then((m) => m.AdminShellComponent),
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    canActivate: [authGuard, roleGuard(...FIELD_ROLES)],
    loadComponent: () =>
      import('./layouts/field-shell.component').then((m) => m.FieldShellComponent),
    children: [
      {
        path: 'home',
        canMatch: [roleMatch('COUNSELLOR')],
        data: { title: 'Home', isHome: true },
        loadComponent: () =>
          import('./features/counsellor/home/counsellor-home.component').then(
            (m) => m.CounsellorHomeComponent,
          ),
      },
      {
        path: 'home',
        canMatch: [roleMatch('DOCTOR')],
        data: { title: 'Home', isHome: true },
        loadComponent: () =>
          import('./features/doctor/home/doctor-home.component').then((m) => m.DoctorHomeComponent),
      },
      {
        path: 'home',
        canMatch: [roleMatch('PHARMACIST')],
        data: { title: 'Home', isHome: true },
        loadComponent: () =>
          import('./features/pharmacist/home/pharmacist-home.component').then(
            (m) => m.PharmacistHomeComponent,
          ),
      },
      {
        path: 'profile',
        data: { title: 'My Profile' },
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'attendance',
        data: { title: 'My Attendance' },
        loadComponent: () =>
          import('./features/attendance/my-attendance.component').then(
            (m) => m.MyAttendanceComponent,
          ),
      },
      {
        path: 'master-sync',
        data: { title: 'Download Master Data' },
        loadComponent: () =>
          import('./features/master-sync/master-sync.component').then((m) => m.MasterSyncComponent),
      },
      {
        path: 'counsellor',
        canMatch: [roleMatch('COUNSELLOR')],
        loadChildren: () =>
          import('./features/counsellor/counsellor.routes').then((m) => m.COUNSELLOR_ROUTES),
      },
      {
        path: 'doctor',
        canMatch: [roleMatch('DOCTOR')],
        loadChildren: () => import('./features/doctor/doctor.routes').then((m) => m.DOCTOR_ROUTES),
      },
      {
        path: 'pharmacist',
        canMatch: [roleMatch('PHARMACIST')],
        loadChildren: () =>
          import('./features/pharmacist/pharmacist.routes').then((m) => m.PHARMACIST_ROUTES),
      },
    ],
  },
  {
    matcher: otherRoleArea,
    canActivate: [authGuard, () => inject(Router).createUrlTree(['/403'])],
    children: [],
  },
  {
    path: '403',
    title: 'No access · Jubicare',
    loadComponent: () =>
      import('./features/errors/error-page.component').then((m) => m.ForbiddenPageComponent),
  },
  ...(environment.useMockBackend
    ? [
        {
          path: '__demo',
          title: 'Demo tools · Jubicare',
          loadComponent: () =>
            import('./features/demo/demo-tools.component').then((m) => m.DemoToolsComponent),
        },
      ]
    : []),
  {
    path: '**',
    title: 'Not found · Jubicare',
    loadComponent: () =>
      import('./features/errors/error-page.component').then((m) => m.NotFoundPageComponent),
  },
];
