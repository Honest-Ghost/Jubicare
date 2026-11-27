/** CO-11 Devices Monthly Report: month picker → rows + per-device status counts. Never raw errors. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  DEVICE_KEYS,
  DEVICE_LABELS,
  DEVICE_STATUSES,
  DEVICE_STATUS_LABELS,
  type DeviceStatus,
} from '@contracts';
import { FieldOpsApi } from '@core/api/operations.api';
import { formatDate, todayIso } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';

@Component({
  selector: 'app-devices-monthly',
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    StatusBadgeComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" class="w-full"
      ><mat-label>Month</mat-label>
      <input
        matInput
        type="month"
        [ngModel]="month()"
        (ngModelChange)="setMonth($event)"
        [max]="maxMonth"
    /></mat-form-field>
    @if (report.error(); as err) {
      <app-error-state [message]="err.message" (retry)="report.load()" />
    } @else if (report.isLoading() || !report.data()) {
      <div class="card p-4"><app-skeleton [rows]="5" [height]="28" /></div>
    } @else if (report.data(); as r) {
      @if (r.rows.length === 0) {
        <app-empty-state
          title="No Data Found!"
          hint="No device reports were submitted in this month."
        />
      } @else {
        <section class="card mb-4 overflow-x-auto" aria-label="Summary">
          <table class="w-full text-sm">
            <caption class="sr-only">
              Summary counts per device and status
            </caption>
            <thead>
              <tr>
                <th scope="col" class="px-2 py-2 text-left text-xs">Device</th>
                @for (s of statuses; track s) {
                  <th scope="col" class="px-1.5 py-2 text-right text-xs leading-tight">
                    <abbr [title]="statusLabels[s]" class="no-underline">{{ shortLabels[s] }}</abbr>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (k of keys; track k) {
                <tr class="border-t border-line">
                  <th scope="row" class="px-2 py-2 text-left font-medium">{{ labels[k] }}</th>
                  @for (s of statuses; track s) {
                    <td class="px-1.5 py-2 text-right">{{ r.summary[k][s] }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </section>
        <ul class="grid gap-2" role="list" aria-label="Submissions">
          @for (row of r.rows; track row.id) {
            <li class="card p-3">
              <p class="mb-2 font-semibold">{{ date(row.reportDate) }}</p>
              <div class="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
                @for (k of keys; track k) {
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-ink-600">{{ labels[k] }}</span><app-status-badge
                      [status]="row[k]"
                    />
                  </div>
                }
              </div>
            </li>
          }
        </ul>
      }
    }
  `,
})
export class DevicesMonthlyComponent {
  private readonly api = inject(FieldOpsApi);
  protected readonly keys = DEVICE_KEYS;
  protected readonly labels = DEVICE_LABELS;
  protected readonly statuses = DEVICE_STATUSES;
  protected readonly statusLabels = DEVICE_STATUS_LABELS;
  /** Compact headers so the 5-column summary fits 390px (full label in the abbr title). */
  protected readonly shortLabels: Readonly<Record<DeviceStatus, string>> = {
    WORKING: 'Working',
    NOT_WORKING: 'Not working',
    NA: 'N/A',
    PURCHASE_REQUESTED: 'Purchase req.',
  };
  protected readonly maxMonth = todayIso().slice(0, 7);
  protected readonly month = signal(this.maxMonth);
  protected readonly report = injectLoadable(() => this.api.deviceMonthly(this.month()));
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');

  protected setMonth(value: string): void {
    if (!/^\d{4}-\d{2}$/.test(value)) return;
    this.month.set(value);
    this.report.load();
  }
}
