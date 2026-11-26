/** "What Did You Know*" Age | Date of Birth toggle (CO-03/CO-05, 05 §5). Switching keeps other values. */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { LIMITS } from '@contracts';
import { isoDate } from '@core/util/date';
import { FormErrorPipe } from './form-error.pipe';
import { AppValidators } from './validators';

export type AgeMode = 'AGE' | 'DOB';
export type AgeOrDobGroup = FormGroup<{
  mode: FormControl<AgeMode>;
  ageYears: FormControl<number | null>;
  ageMonths: FormControl<number | null>;
  dob: FormControl<Date | null>;
}>;

export function createAgeOrDobGroup(): AgeOrDobGroup {
  return new FormGroup({
    mode: new FormControl<AgeMode>('AGE', { nonNullable: true }),
    ageYears: new FormControl<number | null>(null, [
      Validators.required,
      AppValidators.range(LIMITS.AGE_YEARS, 'Age'),
    ]),
    ageMonths: new FormControl<number | null>(0),
    dob: new FormControl<Date | null>({ value: null, disabled: true }, Validators.required),
  });
}

/** Maps the group to the API's `ageYears / ageMonths / dob` fields. */
export function ageOrDobValue(g: AgeOrDobGroup): {
  ageYears: number | null;
  ageMonths: number | null;
  dob: string | null;
} {
  const v = g.getRawValue();
  return v.mode === 'DOB' && v.dob
    ? { ageYears: null, ageMonths: null, dob: isoDate(v.dob) }
    : { ageYears: v.ageYears, ageMonths: v.ageMonths ?? 0, dob: null };
}

@Component({
  selector: 'app-age-or-dob',
  imports: [
    ReactiveFormsModule,
    MatRadioModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="grid gap-2" [formGroup]="group()">
      <legend class="mb-1 text-sm font-medium text-ink-900">
        What Did You Know <span class="text-danger">*</span>
      </legend>
      <mat-radio-group formControlName="mode" class="flex gap-4" aria-label="Age or date of birth">
        <mat-radio-button value="AGE">Age</mat-radio-button>
        <mat-radio-button value="DOB">Date of Birth</mat-radio-button>
      </mat-radio-group>
      @if (group().controls.mode.value === 'AGE') {
        <div class="grid grid-cols-2 gap-3">
          <mat-form-field appearance="outline"
            ><mat-label>Age (years)</mat-label
            ><input
              matInput
              type="number"
              inputmode="numeric"
              formControlName="ageYears"
              min="0"
              max="120"
            />
            <mat-error>{{
              group().controls.ageYears.errors | formError: 'Age'
            }}</mat-error></mat-form-field
          >
          <mat-form-field appearance="outline"
            ><mat-label>Month</mat-label>
            <mat-select formControlName="ageMonths">
              @for (m of months; track m) {
                <mat-option [value]="m">{{ m }}</mat-option>
              }
            </mat-select></mat-form-field
          >
        </div>
      } @else {
        <mat-form-field appearance="outline"
          ><mat-label>Date of Birth</mat-label>
          <input
            matInput
            [matDatepicker]="dobPicker"
            formControlName="dob"
            [max]="today"
            placeholder="DD-MM-YYYY"
          />
          <mat-datepicker-toggle matIconSuffix [for]="dobPicker" /><mat-datepicker
            #dobPicker
            startView="multi-year"
          />
          <mat-error>{{
            group().controls.dob.errors | formError: 'Date of birth'
          }}</mat-error></mat-form-field
        >
      }
    </fieldset>
  `,
})
export class AgeOrDobComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  readonly group = input.required<AgeOrDobGroup>();
  protected readonly months = Array.from({ length: 12 }, (_, i) => i);
  protected readonly today = new Date();

  ngOnInit(): void {
    const { mode, ageYears, ageMonths, dob } = this.group().controls;
    mode.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((m) => {
      const isAge = m === 'AGE';
      for (const c of [ageYears, ageMonths])
        if (isAge) c.enable();
        else c.disable();
      if (isAge) dob.disable();
      else dob.enable();
    });
  }
}
