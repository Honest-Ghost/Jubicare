/** CO-05 "Other" fields: send prescription, date, medication, fees, doctor, previous prescription, remarks. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { LIMITS, type DoctorOption } from '@contracts';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { PhotoCaptureComponent } from '@shared/forms/photo-capture.component';
import { VoiceInputComponent } from '@shared/forms/voice-input.component';
import type { AppointmentForm } from './appointment.form';

@Component({
  selector: 'app-appointment-other-fields',
  imports: [
    ReactiveFormsModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    FormErrorPipe,
    PhotoCaptureComponent,
    VoiceInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let f = form();
    <div class="grid gap-x-3 sm:grid-cols-2" [formGroup]="f">
      <mat-checkbox formControlName="sendPrescription" class="mb-3 sm:col-span-2"
        >Send Prescription</mat-checkbox
      >
      <mat-form-field appearance="outline"
        ><mat-label>Appointment Date</mat-label>
        <input
          matInput
          [matDatepicker]="picker"
          formControlName="appointmentDate"
          placeholder="DD-MM-YYYY"
          required
        />
        <mat-datepicker-toggle matIconSuffix [for]="picker" /><mat-datepicker #picker />
        <mat-error>{{
          f.controls.appointmentDate.errors | formError: 'Appointment date'
        }}</mat-error></mat-form-field
      >
      <fieldset class="mb-4">
        <legend class="mb-1 text-sm font-medium">Currently Taking Any Prescribed Medication</legend>
        <mat-radio-group
          formControlName="takingMedication"
          class="flex gap-4"
          aria-label="Currently taking prescribed medication"
        >
          <mat-radio-button [value]="true">Yes</mat-radio-button
          ><mat-radio-button [value]="false">No</mat-radio-button>
        </mat-radio-group>
      </fieldset>
      <fieldset class="mb-4">
        <legend class="mb-1 text-sm font-medium">
          Fees Paid or Free? <span class="text-danger">*</span>
        </legend>
        <mat-radio-group
          formControlName="feeType"
          class="flex gap-4"
          aria-label="Fees paid or free"
        >
          <mat-radio-button value="PAID">Paid</mat-radio-button
          ><mat-radio-button value="FREE">Free</mat-radio-button>
        </mat-radio-group>
        @if (f.controls.feeType.touched && f.controls.feeType.errors) {
          <p class="text-xs text-danger" role="alert">Select paid or free</p>
        }
      </fieldset>
      @if (f.controls.feeType.value === 'PAID') {
        <mat-form-field appearance="outline"
          ><mat-label>Paid Amount (in Rs)</mat-label>
          <input
            matInput
            type="number"
            inputmode="numeric"
            formControlName="paidAmount"
            min="0"
            required
          />
          <mat-error>{{
            f.controls.paidAmount.errors | formError: 'Paid amount'
          }}</mat-error></mat-form-field
        >
        <div
          class="mb-4 grid grid-cols-4 gap-2 self-end sm:col-span-1"
          role="group"
          aria-label="Quick fee amounts"
        >
          @for (amt of quickFees; track amt) {
            <button
              type="button"
              class="fee-chip"
              [attr.aria-pressed]="f.controls.paidAmount.value === amt"
              (click)="setFee(amt)"
            >
              ₹{{ amt }}
            </button>
          }
        </div>
      }
      <mat-form-field appearance="outline" class="sm:col-span-2"
        ><mat-label>Doctor Assignment</mat-label>
        <mat-select formControlName="doctorId" required>
          @for (d of doctors(); track d.id) {
            <mat-option [value]="d.id"
              >{{ d.name }}
              @if (d.registrationNo) {
                · Reg {{ d.registrationNo }}
              }
            </mat-option>
          } @empty {
            <mat-option disabled>No active doctor in your area</mat-option>
          }
        </mat-select>
        <mat-error>{{
          f.controls.doctorId.errors | formError: 'Doctor assignment'
        }}</mat-error></mat-form-field
      >
      <div class="mb-4 sm:col-span-2">
        <app-photo-capture
          [control]="f.controls.previousPrescription"
          kind="PRESCRIPTION"
          label="Previous Prescription"
          [max]="1"
          [required]="false"
        />
      </div>
      <mat-form-field appearance="outline" class="sm:col-span-2"
        ><mat-label>Patient Remarks</mat-label
        ><textarea
          matInput
          rows="3"
          formControlName="patientRemarks"
          placeholder="Type or use the mic"
          [maxlength]="textMax"
        ></textarea>
      </mat-form-field>
      <div class="-mt-2 mb-2 sm:col-span-2">
        <app-voice-input
          [control]="f.controls.patientRemarks"
          label="patient remarks"
          [maxLength]="textMax"
        />
      </div>
    </div>
  `,
  styles: `
    .fee-chip {
      min-height: 44px;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-control);
      background: var(--surface-0);
      color: var(--text-900);
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
    }
    .fee-chip[aria-pressed='true'] {
      border-color: var(--brand-600);
      background: var(--brand-50);
      color: var(--brand-700);
    }
    .fee-chip:focus-visible {
      outline: 2px solid var(--brand-600);
      outline-offset: 2px;
    }
  `,
})
export class AppointmentOtherFieldsComponent {
  readonly form = input.required<AppointmentForm>();
  protected readonly textMax = LIMITS.TEXT_MAX;
  /** Old-app quick picks for the consultation fee. */
  protected readonly quickFees = [200, 300, 500, 1000] as const;
  protected setFee(amount: number): void {
    const c = this.form().controls.paidAmount;
    c.setValue(amount);
    c.markAsDirty();
    c.markAsTouched();
  }
  readonly doctors = input<readonly DoctorOption[]>([]);
}
