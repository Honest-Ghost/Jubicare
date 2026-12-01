/** CO-05 Basic Details: identity fields with lookup by contact / unique code (prefill + lock). */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { GENDER_LABELS, TRIMESTER_LABELS, toOptions, type PatientCandidate } from '@contracts';
import { AgeOrDobComponent } from '@shared/forms/age-or-dob.component';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { UniqueCodeInputComponent } from '@shared/forms/unique-code-input.component';
import type { AppointmentForm } from './appointment.form';

@Component({
  selector: 'app-appointment-identity',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatCheckboxModule,
    MatSelectModule,
    MatButtonModule,
    FormErrorPipe,
    AgeOrDobComponent,
    UniqueCodeInputComponent,
    CascadingLocationSelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let id = form().controls.identity;
    @if (lockedName()) {
      <div
        class="mb-3 flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm"
        role="status"
      >
        <span
          >Registered patient: <strong>{{ lockedName() }}</strong></span
        >
        <button mat-button type="button" (click)="unlock.emit()">Change</button>
      </div>
    }
    <div class="grid gap-x-3 sm:grid-cols-2" [formGroup]="id">
      <mat-form-field appearance="outline" class="sm:col-span-2"
        ><mat-label>Name</mat-label><input matInput formControlName="name" required />
        <mat-error>{{ id.controls.name.errors | formError: 'Name' }}</mat-error></mat-form-field
      >
      <fieldset class="mb-4 sm:col-span-2">
        <legend class="mb-1 text-sm font-medium">Gender <span class="text-danger">*</span></legend>
        <mat-radio-group formControlName="gender" class="flex flex-wrap gap-4" aria-label="Gender">
          @for (g of genders; track g.value) {
            <mat-radio-button [value]="g.value">{{ g.label }}</mat-radio-button>
          }
        </mat-radio-group>
        @if (id.controls.gender.touched && id.controls.gender.errors) {
          <p class="text-xs text-danger" role="alert">Gender is required</p>
        }
      </fieldset>
      @if (id.getRawValue().gender === 'FEMALE') {
        @let preg = form().controls.pregnancy;
        <div class="grid gap-x-3 sm:col-span-2 sm:grid-cols-2" [formGroup]="preg">
          <mat-checkbox formControlName="isPregnant" class="mb-3 self-center"
            >Is Patient Pregnant?</mat-checkbox
          >
          @if (preg.controls.isPregnant.value) {
            <mat-form-field appearance="outline">
              <mat-label>Trimester</mat-label>
              <mat-select formControlName="trimester" required>
                @for (t of trimesters; track t.value) {
                  <mat-option [value]="t.value">{{ t.label }}</mat-option>
                }
              </mat-select>
              <mat-error>{{ preg.controls.trimester.errors | formError: 'Trimester' }}</mat-error>
            </mat-form-field>
          }
        </div>
      }
      <div class="sm:col-span-2"><app-age-or-dob [group]="id.controls.age" /></div>
      <p class="text-sm text-ink-600 sm:col-span-2">
        Please fill either contact number or unique code.
      </p>
      <div class="flex items-start gap-2 sm:col-span-2">
        <mat-form-field appearance="outline" class="flex-1"
          ><mat-label>Contact Number</mat-label>
          <input matInput formControlName="contactNo" type="tel" inputmode="tel" maxlength="10" />
          <mat-error>{{
            id.controls.contactNo.errors | formError: 'Contact number'
          }}</mat-error></mat-form-field
        >
        <button
          mat-stroked-button
          type="button"
          class="mt-6 shrink-0"
          [disabled]="
            !!lockedName() || !id.controls.contactNo.valid || !id.controls.contactNo.value
          "
          (click)="lookupContact.emit()"
        >
          Find
        </button>
      </div>
      <div class="flex items-start gap-2 sm:col-span-2">
        <div class="flex-1"><app-unique-code-input [group]="id.controls.code" /></div>
        <button
          mat-stroked-button
          type="button"
          class="mt-12 shrink-0"
          [disabled]="!!lockedName()"
          (click)="lookupCode.emit()"
        >
          Find
        </button>
      </div>
      @if (contactOrCodeMissing()) {
        <p class="-mt-2 mb-2 text-xs text-danger sm:col-span-2" role="alert">
          Please fill either contact number or unique code
        </p>
      }
    </div>
    @if (candidates().length) {
      <div class="mb-3 grid gap-2" role="list" aria-label="Matching patients">
        <p class="text-sm font-medium">Matching patients — tap to use</p>
        @for (c of candidates(); track c.id) {
          <button
            type="button"
            role="listitem"
            class="card flex min-h-12 items-center justify-between px-3 py-2 text-left text-sm"
            (click)="pick.emit(c)"
          >
            <span
              ><strong>{{ c.name }}</strong> · {{ c.villageName }}</span
            ><span class="text-ink-600">{{ c.uniqueCode ?? c.contactNo }}</span>
          </button>
        }
      </div>
    }
    <app-cascading-location-select
      [group]="form().controls.location"
      [required]="['blockId', 'villageId']"
    />
  `,
})
export class AppointmentIdentityComponent {
  protected readonly genders = toOptions(GENDER_LABELS);
  protected readonly trimesters = toOptions(TRIMESTER_LABELS);
  readonly form = input.required<AppointmentForm>();
  readonly lockedName = input<string | null>(null);
  readonly candidates = input<readonly PatientCandidate[]>([]);
  readonly contactOrCodeMissing = input(false);
  readonly lookupContact = output<void>();
  readonly lookupCode = output<void>();
  readonly pick = output<PatientCandidate>();
  readonly unlock = output<void>();
}
