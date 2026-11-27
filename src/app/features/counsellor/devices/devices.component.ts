/** CO-10 Health Devices: four required status radio groups; prefilled from the latest report. */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import {
  DEVICE_KEYS,
  DEVICE_LABELS,
  DEVICE_STATUS_LABELS,
  toOptions,
  type DeviceKey,
  type DeviceReportUpsert,
  type DeviceStatus,
} from '@contracts';
import type { ApiError } from '@core/api/api-error';
import { FieldOpsApi } from '@core/api/operations.api';
import { formatDate } from '@core/util/date';
import { revealErrors } from '@shared/forms/server-errors';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { ToastService } from '@shared/ui/toast.service';
import { FormActionsComponent } from '../ui/form-actions.component';
import { injectOnlineGuard } from '../ui/online-guard';

type DeviceForm = FormGroup<Record<DeviceKey, FormControl<DeviceStatus | null>>>;

@Component({
  selector: 'app-devices',
  imports: [
    ReactiveFormsModule,
    MatRadioModule,
    MatButtonModule,
    FormActionsComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (status()) {
      @case ('loading') {
        <div class="card p-4"><app-skeleton [rows]="4" [height]="48" /></div>
      }
      @case ('error') {
        <app-error-state [message]="loadError()" (retry)="load()" />
      }
      @default {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid gap-3">
          @if (lastDate()) {
            <p class="text-sm text-ink-600">Last submitted on {{ lastDate() }}</p>
          }
          @for (k of keys; track k) {
            <fieldset class="card p-4">
              <legend class="sr-only">{{ labels[k] }}</legend>
              <p class="mb-2 font-semibold" aria-hidden="true">
                {{ labels[k] }} <span class="text-danger">*</span>
              </p>
              <mat-radio-group
                [formControlName]="k"
                class="grid grid-cols-2 gap-2"
                [attr.aria-label]="labels[k]"
              >
                @for (o of statuses; track o.value) {
                  <mat-radio-button [value]="o.value">{{ o.label }}</mat-radio-button>
                }
              </mat-radio-group>
              @if (form.controls[k].touched && form.controls[k].errors) {
                <p class="mt-1 text-xs text-danger" role="alert">
                  Select a status for {{ labels[k] }}
                </p>
              }
            </fieldset>
          }
          <app-form-actions
            ><button mat-flat-button type="submit" [disabled]="isBusy()">
              {{ isBusy() ? 'Submitting…' : 'Submit' }}
            </button></app-form-actions
          >
        </form>
      }
    }
  `,
})
export class DevicesComponent implements OnInit {
  private readonly api = inject(FieldOpsApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isOnline = injectOnlineGuard();
  protected readonly keys = DEVICE_KEYS;
  protected readonly labels = DEVICE_LABELS;
  protected readonly statuses = toOptions(DEVICE_STATUS_LABELS);
  protected readonly form: DeviceForm = new FormGroup(
    Object.fromEntries(
      DEVICE_KEYS.map((k) => [k, new FormControl<DeviceStatus | null>(null, Validators.required)]),
    ) as Record<DeviceKey, FormControl<DeviceStatus | null>>,
  );
  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly lastDate = signal<string | null>(null);
  protected readonly isBusy = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api
      .latestDeviceReport()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          if (r) {
            this.form.patchValue(r);
            this.lastDate.set(formatDate(r.reportDate, 'PROFILE'));
          }
          this.status.set('ready');
        },
        error: (e: ApiError) => {
          this.loadError.set(e.message);
          this.status.set('error');
        },
      });
  }

  protected submit(): void {
    if (this.form.invalid) return revealErrors(this.form, this.host.nativeElement);
    if (!this.isOnline() || this.isBusy()) return;
    this.isBusy.set(true);
    this.api
      .saveDeviceReport(this.form.getRawValue() as DeviceReportUpsert)
      .pipe(
        finalize(() => this.isBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('Device status submitted');
          void this.router.navigateByUrl('/home');
        },
        error: (e: ApiError) => this.toast.error(e.message),
      });
  }
}
