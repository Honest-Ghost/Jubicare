/**
 * "Advance Details" for a new patient (CO-05, old-app parity): Aadhaar, height, weight, blood
 * group, category, PWD, PIN code and address. All optional.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { STATIC_OPTION_LISTS } from '@contracts';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import type { AdvanceGroup } from '../families/family.form';

@Component({
  selector: 'app-advance-details-fields',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let a = group();
    @if (a.disabled) {
      <p class="mb-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
        Existing patient: advance details are kept on their record.
      </p>
    }
    <div class="grid gap-x-3 sm:grid-cols-2" [formGroup]="a">
      <mat-form-field appearance="outline" class="sm:col-span-2">
        <mat-label>Aadhaar Number</mat-label>
        <input
          matInput
          formControlName="nationalId"
          type="password"
          inputmode="numeric"
          maxlength="12"
          autocomplete="off"
        />
        <mat-hint>12 digits · hidden while typing</mat-hint>
        <mat-error>{{ a.controls.nationalId.errors | formError: 'Aadhaar number' }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Height (cm)</mat-label>
        <input
          matInput
          type="number"
          inputmode="decimal"
          placeholder="e.g. 160.5"
          formControlName="heightCm"
        />
        <mat-error>{{ a.controls.heightCm.errors | formError: 'Height' }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Weight (kg)</mat-label>
        <input
          matInput
          type="number"
          inputmode="decimal"
          placeholder="e.g. 55.2"
          formControlName="weightKg"
        />
        <mat-error>{{ a.controls.weightKg.errors | formError: 'Weight' }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Blood Group</mat-label>
        <mat-select formControlName="bloodGroup">
          <mat-option [value]="null">—</mat-option>
          @for (o of opts.bloodGroups; track o.value) {
            <mat-option [value]="o.value">{{ o.label }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Category</mat-label>
        <mat-select formControlName="category">
          <mat-option [value]="null">—</mat-option>
          @for (o of opts.categories; track o.value) {
            <mat-option [value]="o.value">{{ o.label }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <fieldset class="mb-4">
        <legend class="mb-1 text-sm font-medium">Person with Disability (PWD)</legend>
        <mat-radio-group
          formControlName="isPwd"
          class="flex gap-4"
          aria-label="Person with disability"
        >
          <mat-radio-button [value]="true">Yes</mat-radio-button>
          <mat-radio-button [value]="false">No</mat-radio-button>
        </mat-radio-group>
      </fieldset>
      <mat-form-field appearance="outline">
        <mat-label>Pin Code</mat-label>
        <input matInput formControlName="pinCode" inputmode="numeric" maxlength="6" />
        <mat-error>{{ a.controls.pinCode.errors | formError: 'Pin code' }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline" class="sm:col-span-2">
        <mat-label>Address</mat-label>
        <textarea
          matInput
          rows="2"
          placeholder="House / street / landmark"
          formControlName="address"
        ></textarea>
      </mat-form-field>
    </div>
  `,
})
export class AdvanceDetailsFieldsComponent {
  readonly group = input.required<AdvanceGroup>();
  protected readonly opts = STATIC_OPTION_LISTS;
}
