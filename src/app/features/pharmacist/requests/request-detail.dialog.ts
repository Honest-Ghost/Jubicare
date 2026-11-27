/** PH-05 request detail: items + status history; Confirm Received on DISPATCHED (confirm). */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { filter, finalize, switchMap } from 'rxjs';
import { MEDICINE_REQUEST_STATUS_LABELS, type MedicineRequestStatus } from '@contracts';
import { MedicineRequestsApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import { formatDateTime } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { ToastService } from '@shared/ui/toast.service';

@Component({
  selector: 'app-request-detail-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    StatusBadgeComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Request {{ detail.data()?.code ?? '' }}</h2>
    <mat-dialog-content>
      @if (detail.data(); as d) {
        <p class="mb-3 flex items-center gap-2 text-sm">
          <app-status-badge [status]="d.status" />
          <span class="text-ink-600">{{ dateTime(d.requestedAt) }}</span>
        </p>
        <table class="w-full border-collapse text-sm">
          <caption class="sr-only">
            Requested medicines
          </caption>
          <thead>
            <tr class="bg-surface-50">
              <th scope="col" class="border border-line px-3 py-2 text-left">Medicine</th>
              <th scope="col" class="border border-line px-3 py-2 text-right">Quantity</th>
            </tr>
          </thead>
          <tbody>
            @for (i of d.items; track i.medicineId) {
              <tr>
                <td class="border border-line px-3 py-2">{{ i.medicineName }}</td>
                <td class="border border-line px-3 py-2 text-right">{{ i.quantity }}</td>
              </tr>
            }
          </tbody>
        </table>
        <h3 class="mb-2 mt-4 text-sm font-semibold">History</h3>
        <ol class="grid gap-1 text-sm">
          @for (h of d.history; track $index) {
            <li>
              {{ dateTime(h.changedAt) }} — {{ label(h.toStatus) }}
              <span class="text-ink-600">by {{ h.changedByName }}</span>
            </li>
          }
        </ol>
      } @else if (detail.status() === 'error') {
        <app-error-state [message]="detail.error()?.message ?? ''" (retry)="detail.load()" />
      } @else {
        <app-skeleton [rows]="4" [height]="28" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Close</button>
      @if (detail.data()?.status === 'DISPATCHED') {
        <button mat-flat-button type="button" [disabled]="isSaving()" (click)="confirmReceived()">
          {{ isSaving() ? 'Saving…' : 'Confirm Received' }}
        </button>
      }
    </mat-dialog-actions>
  `,
})
export class RequestDetailDialogComponent {
  private readonly id = inject<string>(MAT_DIALOG_DATA);
  private readonly api = inject(MedicineRequestsApi);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly ref = inject<MatDialogRef<RequestDetailDialogComponent, boolean>>(MatDialogRef);
  protected readonly detail = injectLoadable(() => this.api.detail(this.id));
  protected readonly isSaving = signal(false);
  protected readonly dateTime = formatDateTime;
  protected readonly label = (s: MedicineRequestStatus) => MEDICINE_REQUEST_STATUS_LABELS[s];

  protected confirmReceived(): void {
    this.confirm
      .confirm({
        title: 'Confirm received?',
        message: 'Confirm that all dispatched medicines reached you.',
        confirmLabel: 'Confirm Received',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.isSaving.set(true);
          return this.api
            .transition(this.id, 'DELIVERED')
            .pipe(finalize(() => this.isSaving.set(false)));
        }),
      )
      .subscribe({
        next: (d) => {
          this.detail.set(d);
          this.toast.success('Marked as received');
          this.ref.close(true);
        },
        error: (e: unknown) => this.toast.error(toApiError(e).message),
      });
  }
}
