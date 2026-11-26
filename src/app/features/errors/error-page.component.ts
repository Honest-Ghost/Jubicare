/** 403 and 404 pages (02 §7.1: deep links to forbidden routes show 403). */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';

@Component({
  selector: 'app-error-page',
  imports: [MatButtonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="main" class="grid min-h-dvh place-items-center bg-surface-50 p-6 text-center">
      <div class="card max-w-md p-8">
        <p class="text-5xl font-bold text-brand-600">{{ code() }}</p>
        <h1 class="mt-2 text-xl font-semibold">{{ title() }}</h1>
        <p class="mt-2 text-ink-600">{{ message() }}</p>
        <a
          mat-flat-button
          class="mt-6"
          [routerLink]="auth.isAuthenticated() ? auth.homeRoute() : '/login'"
          >{{ auth.isAuthenticated() ? 'Go to home' : 'Sign in' }}</a
        >
      </div>
    </main>
  `,
})
export class ErrorPageComponent {
  protected readonly auth = inject(AuthStore);
  readonly code = input('404');
  readonly title = input('Page not found');
  readonly message = input("The page you're looking for doesn't exist.");
}

@Component({
  selector: 'app-forbidden-page',
  imports: [ErrorPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-error-page
    code="403"
    title="No access"
    message="Your role doesn't have access to this page."
  />`,
})
export class ForbiddenPageComponent {}

@Component({
  selector: 'app-not-found-page',
  imports: [ErrorPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-error-page />`,
})
export class NotFoundPageComponent {}
