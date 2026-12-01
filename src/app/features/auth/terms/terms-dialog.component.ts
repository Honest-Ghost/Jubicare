/**
 * Terms and Conditions gate (old-app parity): shown once per user after sign-in, until they tick
 * "I agree" and submit. Cannot be dismissed; "Sign out" is the only other way out. Acceptance is
 * recorded server-side (POST /auth/terms) so it follows the user across devices.
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { LucideDynamicIcon, LucideScale } from '@lucide/angular';
import { finalize } from 'rxjs';
import { toApiError } from '@core/api/api-error';
import { AuthStore } from '@core/auth/auth.store';

export const TERMS: readonly string[] = [
  'The application is intended to support healthcare service delivery, patient management, and coordination among healthcare personnel.',
  'Diagnosis, treatment decisions and prescription authorisation remain the responsibility of the qualified and authorised doctor.',
  'All users must perform activities only within their assigned roles and access permissions.',
  'Users are responsible for ensuring that the patient information, clinical records and prescriptions they enter are accurate and complete.',
  'Users must maintain patient confidentiality and protect all personal and medical information accessed through the application.',
  'Login credentials must be kept secure and must not be shared with unauthorised persons.',
  'Users must not misuse the application, access unauthorised information, or alter records without proper authorisation.',
  'Users must comply with applicable laws, professional standards, clinical protocols, and organisational policies while using the application.',
  'The application may experience errors or technical interruptions. Users must independently verify critical information and prioritise patient safety.',
  'Application usage may be logged or monitored for security, audit, and quality assurance purposes, subject to applicable policies and laws.',
  'By selecting Submit, you confirm that you have read, understood, and agree to comply with these Terms and Conditions.',
];

@Component({
  selector: 'app-terms-dialog',
  imports: [MatDialogModule, MatButtonModule, MatCheckboxModule, FormsModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="flex items-center gap-2">
      <svg [lucideIcon]="icon" [size]="22" class="text-brand-600"></svg>Terms and Conditions
    </h2>
    <mat-dialog-content class="terms" tabindex="0">
      <p class="mb-3 font-medium text-ink-900">
        By using this application, you agree to the following Terms and Conditions:
      </p>
      <ul class="grid list-disc gap-2 pl-5 text-ink-700">
        @for (t of terms; track $index) {
          <li>{{ t }}</li>
        }
      </ul>
    </mat-dialog-content>
    <div class="grid gap-3 border-t border-line px-6 pb-5 pt-3">
      <mat-checkbox [(ngModel)]="agreed">I agree to the above Terms and Conditions.</mat-checkbox>
      @if (error()) {
        <p class="text-xs text-danger" role="alert">{{ error() }}</p>
      }
      <button
        mat-flat-button
        type="button"
        class="min-h-12"
        [disabled]="!agreed() || isSaving()"
        (click)="submit()"
      >
        {{ isSaving() ? 'Submitting…' : 'Submit' }}
      </button>
      <button mat-button type="button" class="min-h-11" (click)="auth.logout(); ref.close()">
        Sign out
      </button>
    </div>
  `,
  styles: `
    .terms {
      max-height: min(60dvh, 520px);
      font-size: 15px;
      line-height: 1.5;
    }
  `,
})
export class TermsDialogComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly ref = inject(MatDialogRef<TermsDialogComponent>);
  protected readonly icon = LucideScale;
  protected readonly terms = TERMS;
  protected readonly agreed = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    this.isSaving.set(true);
    this.error.set(null);
    this.auth
      .acceptTerms()
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => this.ref.close(true),
        error: (e: unknown) => this.error.set(toApiError(e).message),
      });
  }
}
