/** Seven optional vitals with range validation and optional "Read from device" (CO-05, DR-04). */
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LucideBluetooth, LucideDynamicIcon } from '@lucide/angular';
import { VITAL_KEYS, VITAL_LABELS, type VitalKey, type Vitals } from '@contracts';
import { DeviceBridge } from '@core/device/device-bridge';
import { FormErrorPipe } from './form-error.pipe';
import { AppValidators } from './validators';

export type VitalsGroup = FormGroup<Record<VitalKey, FormControl<number | null>>>;

export function createVitalsGroup(initial: Partial<Vitals> = {}): VitalsGroup {
  const controls = Object.fromEntries(
    VITAL_KEYS.map((k) => [
      k,
      new FormControl<number | null>(
        initial[k] ?? null,
        AppValidators.vital(k, VITAL_LABELS[k].label),
      ),
    ]),
  ) as Record<VitalKey, FormControl<number | null>>;
  return new FormGroup(controls, {
    validators: AppValidators.notLessThan(
      'bpLow',
      'bpHigh',
      'BP High must be greater than BP Low',
      true,
    ),
  });
}

/** Group value → API vitals (empty strings become null). */
export function vitalsValue(g: VitalsGroup): Vitals {
  const raw = g.getRawValue();
  return Object.fromEntries(
    VITAL_KEYS.map((k) => [
      k,
      raw[k] === null || (raw[k] as unknown) === '' ? null : Number(raw[k]),
    ]),
  ) as Vitals;
}

@Component({
  selector: 'app-vitals-fields',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTooltipModule,
    LucideDynamicIcon,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    /* Phone (2 cols): a lone last field spans the row so its long label isn't truncated. */
    @media (max-width: 639px) {
      .vitals > :last-child:nth-child(odd) {
        grid-column: 1 / -1;
      }
    }
  `,
  template: `
    <div class="vitals grid grid-cols-2 gap-x-3 sm:grid-cols-3" [formGroup]="group()">
      @for (k of keys; track k) {
        <mat-form-field appearance="outline">
          <mat-label>{{ labels[k].label }} ({{ labels[k].unit }})</mat-label>
          <input
            matInput
            type="number"
            [attr.inputmode]="
              k === 'temperatureF' || k === 'hemoglobin' || k === 'sugarMgdl'
                ? 'decimal'
                : 'numeric'
            "
            [formControlName]="k"
            placeholder="NA"
          />
          @if (bridge.status() === 'connected') {
            <button
              matIconSuffix
              mat-icon-button
              type="button"
              [matTooltip]="'Read ' + labels[k].label + ' from device'"
              [attr.aria-label]="'Read ' + labels[k].label + ' from device'"
              [disabled]="reading() === k"
              (click)="read(k)"
            >
              <svg [lucideIcon]="btIcon" [size]="16"></svg>
            </button>
          }
          <mat-error>{{ group().controls[k].errors | formError: labels[k].label }}</mat-error>
        </mat-form-field>
      }
    </div>
    @if (group().errors?.['bpHighOrder']; as msg) {
      <p class="-mt-2 text-xs text-danger" role="alert">{{ msg }}</p>
    }
  `,
})
export class VitalsFieldsComponent {
  protected readonly bridge = inject(DeviceBridge);
  protected readonly btIcon = LucideBluetooth;
  protected readonly keys = VITAL_KEYS;
  protected readonly labels = VITAL_LABELS;
  protected readonly reading = signal<VitalKey | null>(null);
  readonly group = input.required<VitalsGroup>();

  protected async read(key: VitalKey): Promise<void> {
    this.reading.set(key);
    try {
      this.group().controls[key].setValue(await this.bridge.read(key));
      this.group().controls[key].markAsDirty();
    } finally {
      this.reading.set(null);
    }
  }
}
