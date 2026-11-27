/** 🔒 Reset password (POST /staff/:role/:id/reset-password). */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { LIMITS, type StaffRoleSlug } from '@contracts';
import { toApiError } from '@core/api/api-error';
import { StaffApi } from '@core/api/people.api';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { ToastService } from '@shared/ui/toast.service';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';

export interface ResetPasswordData {
  readonly role: StaffRoleSlug;
  readonly id: string;
  readonly name: string;
}

@Component({
  selector: 'app-reset-password-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FormErrorPipe,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Reset password</h2>
    <form (ngSubmit)="save()" novalidate>
      <mat-dialog-content>
        <p class="mb-3 text-sm text-ink-600">
          Set a new password for {{ data.name }}. Their other sessions are signed out.
        </p>
        <mat-form-field appearance="outline"
          ><mat-label>New password</mat-label>
          <input
            matInput
            type="password"
            [formControl]="password"
            autocomplete="new-password"
            required
            cdkFocusInitial
          />
          <mat-error>{{ password.errors | formError: 'Password' }}</mat-error></mat-form-field
        >
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="isSaving()">Reset</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ResetPasswordDialog {
  protected readonly data = inject<ResetPasswordData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef);
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  protected readonly isSaving = signal(false);
  protected readonly password = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(LIMITS.PASSWORD_MIN_LENGTH)],
  });

  protected save(): void {
    if (this.password.invalid) return this.password.markAsTouched();
    this.isSaving.set(true);
    this.api
      .resetPassword(this.data.role, this.data.id, this.password.value)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Password reset');
          this.ref.close(true);
        },
        error: (e: unknown) => this.password.setErrors({ server: toApiError(e).message }),
      });
  }
}
