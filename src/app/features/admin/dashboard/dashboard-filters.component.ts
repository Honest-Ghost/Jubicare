/** AD-01 filters: State → District → Block, From/To, quick range radios (This Month default). */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { LucideDynamicIcon, LucideSlidersHorizontal } from '@lucide/angular';
import { map } from 'rxjs';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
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
    MatButtonToggleModule,
    CascadingLocationSelectComponent,
    LucideDynamicIcon,
  ],
  styles: `
    .filters-btn {
      --mat-button-outlined-container-height: 36px;
    }
    .badge {
      margin-left: 6px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--brand-600);
      color: #fff;
      font-size: 11px;
      line-height: 18px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="apply()" aria-label="Dashboard filters">
      <div class="flex flex-wrap items-center justify-end gap-2">
        <mat-button-toggle-group
          formControlName="preset"
          hideSingleSelectionIndicator
          class="segmented"
          aria-label="Quick range"
        >
          @for (p of presets; track p.value) {
            <mat-button-toggle [value]="p.value">{{ p.label }}</mat-button-toggle>
          }
        </mat-button-toggle-group>
        <button
          mat-stroked-button
          type="button"
          class="filters-btn"
          [attr.aria-expanded]="open()"
          aria-controls="dashboard-filter-panel"
          (click)="open.set(!open())"
        >
          <svg [lucideIcon]="filterIcon" [size]="16" aria-hidden="true"></svg>Filters
          @if (activeCount()) {
            <span class="badge">{{ activeCount() }}</span>
          }
        </button>
      </div>
      @if (open()) {
        <div
          id="dashboard-filter-panel"
          class="card mt-3 grid gap-x-3 p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <app-cascading-location-select
            [group]="form.controls.location"
            [inline]="true"
            subscriptSizing="dynamic"
          />
          <mat-form-field subscriptSizing="dynamic"
            ><mat-label>From</mat-label
            ><input
              matInput
              [matDatepicker]="fromPicker"
              formControlName="from" /><mat-datepicker-toggle
              matIconSuffix
              [for]="fromPicker" /><mat-datepicker #fromPicker
          /></mat-form-field>
          <mat-form-field subscriptSizing="dynamic"
            ><mat-label>To</mat-label
            ><input
              matInput
              [matDatepicker]="toPicker"
              formControlName="to" /><mat-datepicker-toggle
              matIconSuffix
              [for]="toPicker" /><mat-datepicker #toPicker
          /></mat-form-field>
          <div
            class="flex items-center justify-end gap-2 self-end pt-3 sm:col-span-2 lg:col-span-1"
          >
            <button mat-stroked-button type="button" (click)="reset()">Reset</button
            ><button mat-flat-button type="submit">Apply</button>
          </div>
        </div>
      }
    </form>
  `,
})
export class DashboardFiltersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly presets = DATE_PRESETS;
  readonly changed = output<DashboardFilters>();
  protected readonly filterIcon = LucideSlidersHorizontal;
  protected readonly open = signal(false);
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

  /** Location filters + a custom (non-preset) date range count as active filters. */
  protected readonly activeCount = toSignal(
    this.form.valueChanges.pipe(
      map(() => {
        const v = this.form.getRawValue();
        const loc = [v.location.stateId, v.location.districtId, v.location.blockId].filter(Boolean);
        return loc.length + (v.preset ? 0 : 1);
      }),
    ),
    { initialValue: 0 },
  );

  ngOnInit(): void {
    this.setPreset(DEFAULT_PRESET);
    this.form.controls.preset.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((p) => {
        if (!p) return;
        this.setPreset(p);
        this.apply(); // quick ranges apply instantly
      });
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
