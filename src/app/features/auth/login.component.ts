/** SH-01 Login: username, password (show/hide), server captcha; generic error; role redirect. */
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import {
  LucideDynamicIcon,
  LucideEye,
  LucideEyeOff,
  LucideLockKeyhole,
  LucideRefreshCw,
  LucideUserRound,
} from '@lucide/angular';
import { finalize } from 'rxjs';
import { LOGIN_FAILED_MESSAGE, SESSION, type CaptchaResponse } from '@contracts';
import { toApiError } from '@core/api/api-error';
import { AuthApi } from '@core/auth/auth.api';
import { AuthStore } from '@core/auth/auth.store';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    LucideDynamicIcon,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .title {
      font-size: 28px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--text-900);
    }
    .intro-text {
      margin: 6px 0 28px;
      font-size: 15px;
      color: var(--text-400);
    }
    .field-ico {
      margin: 0 2px 0 12px;
      color: var(--text-400);
    }
    .captcha-label {
      display: block;
      margin: 0 0 6px;
      font-size: 13px;
      font-weight: 500;
      line-height: 18px;
      color: var(--text-900);
    }
    .req {
      margin-left: 2px;
      color: var(--danger);
    }
    .captcha-box {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      gap: 2px;
      height: var(--control-height);
      padding: 0 2px 0 4px;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-control);
      background: #fff;
    }
    .signin {
      --mat-button-filled-container-height: 48px;
      --mat-button-filled-label-text-size: 15px;
      --mat-button-filled-label-text-weight: 600;
    }
    .help {
      margin-top: 16px;
      font-size: 13px;
      text-align: center;
      color: var(--text-400);
    }
    @media (max-width: 1023px) {
      .title {
        font-size: 24px;
      }
      .intro-text {
        margin-bottom: 20px;
      }
    }
    /* Short desktop windows: tighter rhythm so everything fits without scrolling. */
    @media (min-width: 1024px) and (max-height: 760px) {
      .title {
        font-size: 25px;
      }
      .intro-text {
        margin-bottom: 18px;
      }
      .signin {
        --mat-button-filled-container-height: 44px;
      }
    }
  `,

  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly authApi = inject(AuthApi);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  readonly returnUrl = input<string>();
  readonly expired = input<string>();
  protected readonly icons = {
    eye: LucideEye,
    eyeOff: LucideEyeOff,
    refresh: LucideRefreshCw,
    user: LucideUserRound,
    lock: LucideLockKeyhole,
  };
  protected readonly captcha = signal<CaptchaResponse | null>(null);
  protected readonly isPasswordVisible = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly isRotating = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly captchaLength = SESSION.CAPTCHA_LENGTH;
  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    captchaText: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(SESSION.CAPTCHA_LENGTH),
        Validators.maxLength(SESSION.CAPTCHA_LENGTH),
      ],
    }),
  });

  constructor() {
    this.refreshCaptcha();
  }

  protected refreshCaptcha(): void {
    this.isRotating.set(true);
    this.form.controls.captchaText.reset('');
    this.authApi
      .captcha()
      .pipe(finalize(() => this.isRotating.set(false)))
      .subscribe({
        next: (c) => this.captcha.set(c),
        error: (e: unknown) => this.error.set(toApiError(e).message),
      });
  }

  protected submit(): void {
    const captcha = this.captcha();
    if (this.form.invalid || !captcha || this.isBusy()) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.isBusy.set(true);
    this.auth
      .login({ ...this.form.getRawValue(), captchaId: captcha.captchaId })
      .pipe(finalize(() => this.isBusy.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.safeReturnUrl() ?? this.auth.homeRoute()),
        error: (e: unknown) => {
          const err = toApiError(e);
          this.error.set(
            err.code === 'RATE_LIMITED' || err.code === 'NETWORK'
              ? err.message
              : LOGIN_FAILED_MESSAGE,
          );
          this.form.controls.password.reset('');
          this.refreshCaptcha();
        },
      });
  }

  /** Only same-app relative URLs are honoured (no open redirects). */
  private safeReturnUrl(): string | null {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : null;
  }
}
