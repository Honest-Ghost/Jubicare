/**
 * CO-10 Health Devices: four required status radio groups prefilled from the latest report, plus the
 * old app's "Past Device Status Submissions" (this month's reports, newest first).
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { finalize } from 'rxjs';
import {
  DEVICE_KEYS,
  DEVICE_LABELS,
  DEVICE_STATUS_LABELS,
  toOptions,
  type DeviceKey,
  type DeviceReport,
  type DeviceReportUpsert,
  type DeviceStatus,
} from '@contracts';
import type { ApiError } from '@core/api/api-error';
import { FieldOpsApi } from '@core/api/operations.api';
import { formatDate } from '@core/util/date';
import { revealErrors } from '@shared/forms/server-errors';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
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
    StatusBadgeComponent,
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
          <p class="text-sm text-ink-600">
            Set each device's status, then Submit.
            @if (lastDate()) {
              Last submitted on {{ lastDate() }}.
            }
          </p>
          <div class="grid gap-3 md:grid-cols-2">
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
          </div>
          <app-form-actions
            ><button mat-flat-button type="submit" [disabled]="isBusy()">
              {{ isBusy() ? 'Submitting…' : 'Submit' }}
            </button></app-form-actions
          >
        </form>
        <section class="card mt-4 overflow-hidden" aria-labelledby="past-devices">
          <h2
            id="past-devices"
            class="flex items-center gap-2 border-b border-line px-4 py-3 font-semibold"
          >
            <span class="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true"></span>Past Device
            Status Submissions
          </h2>
          @if (past() === null) {
            <div class="p-4"><app-skeleton [rows]="2" [height]="40" /></div>
          } @else if (past()!.length === 0) {
            <p class="px-4 py-6 text-center text-sm text-ink-600">
              No submissions this month yet. Use the form above.
            </p>
          } @else {
            <ul class="divide-y divide-line">
              @for (r of past(); track r.id) {
                <li class="grid gap-2 px-4 py-3">
                  <p class="font-semibold text-ink-900">{{ date(r.reportDate) }}</p>
                  <div class="flex flex-wrap gap-2">
                    @for (k of keys; track k) {
                      <span class="inline-flex items-center gap-1 text-xs text-ink-600"
                        >{{ labels[k] }}: <app-status-badge [status]="r[k]"
                      /></span>
                    }
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      }
    }
  `,
})
export class DevicesComponent implements OnInit {
  private readonly api = inject(FieldOpsApi);
  private readonly toast = inject(ToastService);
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
  private readonly monthRows = signal<DeviceReport[] | null>(null);
  protected readonly past = computed(() =>
    this.monthRows()
      ? [...(this.monthRows() as DeviceReport[])].sort((a, b) =>
          b.reportDate.localeCompare(a.reportDate),
        )
      : null,
  );
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');

  ngOnInit(): void {
    this.load();
    this.loadPast();
  }

  private loadPast(): void {
    const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })
      .format(new Date())
      .slice(0, 7);
    this.api
      .deviceMonthly(month)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (m) => this.monthRows.set(m.rows),
        error: () => this.monthRows.set([]),
      });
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
          this.load();
          this.loadPast();
        },
        error: (e: ApiError) => this.toast.error(e.message),
      });
  }
}
