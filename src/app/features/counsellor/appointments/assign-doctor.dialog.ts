/** Assign a doctor to a Not Assigned appointment (PATCH /appointments/:id/assign). */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { finalize, type Observable } from 'rxjs';
import type { AppointmentRow } from '@contracts';
import { toApiError } from '@core/api/api-error';
import { AppointmentsApi } from '@core/api/care.api';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';

@Component({
  selector: 'app-assign-doctor-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Assign doctor</h2>
    <mat-dialog-content>
      <p class="mb-3 text-sm text-ink-600">{{ row.patientName }} · {{ row.villageName }}</p>
      <mat-form-field appearance="outline"
        ><mat-label>Doctor</mat-label>
        <mat-select [formControl]="doctor">
          @for (d of doctors(); track d.id) {
            <mat-option [value]="d.id">{{ d.name }}</mat-option>
          }
        </mat-select></mat-form-field
      >
      @if (error()) {
        <p class="text-sm text-danger" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button
        mat-flat-button
        type="button"
        [disabled]="doctor.invalid || isBusy()"
        (click)="save()"
      >
        {{ isBusy() ? 'Assigning…' : 'Assign' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class AssignDoctorDialogComponent {
  protected readonly row = inject<AppointmentRow>(MAT_DIALOG_DATA);
  private readonly ref =
    inject<MatDialogRef<AssignDoctorDialogComponent, AppointmentRow>>(MatDialogRef);
  private readonly api = inject(AppointmentsApi);
  protected readonly doctors = toSignal(inject(MasterOptionsApi).doctors(), { initialValue: [] });
  protected readonly doctor = new FormControl<string | null>(null, Validators.required);
  protected readonly isBusy = signal(false);
  protected readonly error = signal<string | null>(null);

  static open(dialog: MatDialog, row: AppointmentRow): Observable<AppointmentRow | undefined> {
    return dialog
      .open<AssignDoctorDialogComponent, AppointmentRow, AppointmentRow>(
        AssignDoctorDialogComponent,
        { data: row, width: '420px', maxWidth: '94vw' },
      )
      .afterClosed();
  }

  protected save(): void {
    if (!this.doctor.value) return;
    this.isBusy.set(true);
    this.api
      .assign(this.row.id, this.doctor.value)
      .pipe(finalize(() => this.isBusy.set(false)))
      .subscribe({
        next: (r) => this.ref.close(r),
        error: (e: unknown) => this.error.set(toApiError(e).message),
      });
  }
}
