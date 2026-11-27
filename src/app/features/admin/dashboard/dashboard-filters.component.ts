/** AD-01 filters: State → District → Block, From/To, quick range radios (This Month default). */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { isoDate } from '@core/util/date';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import type { DashboardFilters } from './dashboard-query';
import { DATE_PRESETS, presetRange, type DatePreset } from './date-presets';

const DEFAULT_PRESET: DatePreset = 'MONTH';
const toDate = (iso: string) => new Date(`${iso}T12:00:00`);

@Component({
  selector: 'app-dashboard-filters',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    CascadingLocationSelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      class="card grid gap-3 p-4"
      [formGroup]="form"
      (ngSubmit)="apply()"
      aria-label="Dashboard filters"
    >
      <div class="grid gap-3 lg:grid-cols-[3fr_2fr]">
        <app-cascading-location-select
          [group]="form.controls.location"
          gridClass="sm:grid-cols-3"
        />
        <div class="grid grid-cols-2 gap-3">
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><mat-label>From</mat-label
            ><input
              matInput
              [matDatepicker]="fromPicker"
              formControlName="from" /><mat-datepicker-toggle
              matIconSuffix
              [for]="fromPicker" /><mat-datepicker #fromPicker
          /></mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><mat-label>To</mat-label
            ><input
              matInput
              [matDatepicker]="toPicker"
              formControlName="to" /><mat-datepicker-toggle
              matIconSuffix
              [for]="toPicker" /><mat-datepicker #toPicker
          /></mat-form-field>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <mat-radio-group
          formControlName="preset"
          class="flex flex-wrap gap-x-4"
          aria-label="Quick range"
        >
          @for (p of presets; track p.value) {
            <mat-radio-button [value]="p.value">{{ p.label }}</mat-radio-button>
          }
        </mat-radio-group>
        <div class="flex gap-2">
          <button mat-stroked-button type="button" (click)="reset()">Reset</button
          ><button mat-flat-button type="submit">Apply</button>
        </div>
      </div>
    </form>
  `,
})
export class DashboardFiltersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly presets = DATE_PRESETS;
  readonly changed = output<DashboardFilters>();
  protected readonly form = new FormGroup({
    location: new FormGroup({
      stateId: new FormControl<string | null>(null),
      districtId: new FormControl<string | null>(null),
      blockId: new FormControl<string | null>(null),
    }),
    from: new FormControl<Date | null>(null),
    to: new FormControl<Date | null>(null),
    preset: new FormControl<DatePreset | null>(DEFAULT_PRESET),
  });

  ngOnInit(): void {
    this.setPreset(DEFAULT_PRESET);
    this.form.controls.preset.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((p) => p && this.setPreset(p));
    for (const c of [this.form.controls.from, this.form.controls.to]) {
      c.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.form.controls.preset.setValue(null, { emitEvent: false }));
    }
    this.apply();
  }

  /** Initial value for the page before the first emit. */
  static defaults(): DashboardFilters {
    return { stateId: '', districtId: '', blockId: '', ...presetRange(DEFAULT_PRESET) };
  }

  protected apply(): void {
    const v = this.form.getRawValue();
    this.changed.emit({
      stateId: v.location.stateId ?? '',
      districtId: v.location.districtId ?? '',
      blockId: v.location.blockId ?? '',
      fromDate: v.from ? isoDate(v.from) : '',
      toDate: v.to ? isoDate(v.to) : '',
    });
  }

  protected reset(): void {
    this.form.controls.location.reset();
    this.form.controls.preset.setValue(DEFAULT_PRESET);
    this.setPreset(DEFAULT_PRESET);
    this.apply();
  }

  private setPreset(p: DatePreset): void {
    const r = presetRange(p);
    this.form.patchValue({ from: toDate(r.fromDate), to: toDate(r.toDate) }, { emitEvent: false });
  }
}
