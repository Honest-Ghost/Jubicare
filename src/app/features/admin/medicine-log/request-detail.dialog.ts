/** AD-17 👁: request items + status history. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MEDICINE_REQUEST_STATUS_LABELS } from '@contracts';
import { MedicineRequestsApi } from '@core/api/care.api';
import { formatDateTime } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';

@Component({
  selector: 'app-request-detail-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    StatusBadgeComponent,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Request {{ detail.data()?.code ?? '' }}</h2>
    <mat-dialog-content>
      @if (detail.data(); as d) {
        <div class="mb-3 flex items-center gap-2 text-sm">
          <app-status-badge [status]="d.status" />
          <span class="text-ink-600">by {{ d.requestedByName }} · {{ fmt(d.requestedAt) }}</span>
        </div>
        <table class="w-full text-sm">
          <caption class="sr-only">
            Requested medicines
          </caption>
          <thead>
            <tr class="text-left text-ink-600">
              <th scope="col" class="py-1">Medicine</th>
              <th scope="col" class="py-1 text-right">Quantity</th>
            </tr>
          </thead>
          <tbody>
            @for (i of d.items; track i.medicineId) {
              <tr class="border-t border-line">
                <td class="py-1.5">{{ i.medicineName }}</td>
                <td class="py-1.5 text-right">{{ i.quantity }}</td>
              </tr>
            }
          </tbody>
        </table>
        <h3 class="mb-1 mt-4 text-sm font-semibold">History</h3>
        <ol class="grid gap-1 text-sm">
          @for (h of d.history; track $index) {
            <li class="flex justify-between gap-2">
              <span
                >{{ h.fromStatus ? labels[h.fromStatus] + ' → ' : '' }}{{ labels[h.toStatus] }} ·
                {{ h.changedByName }}</span
              ><span class="text-ink-600">{{ fmt(h.changedAt) }}</span>
            </li>
          }
        </ol>
      } @else if (detail.error(); as err) {
        <app-error-state [message]="err.message" (retry)="detail.load()" />
      } @else {
        <app-skeleton [rows]="5" />
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"
      ><button mat-button type="button" mat-dialog-close cdkFocusInitial>
        Close
      </button></mat-dialog-actions
    >
  `,
})
export class RequestDetailDialog {
  private readonly api = inject(MedicineRequestsApi);
  private readonly id = inject<string>(MAT_DIALOG_DATA);
  protected readonly labels = MEDICINE_REQUEST_STATUS_LABELS;
  protected readonly fmt = formatDateTime;
  protected readonly detail = injectLoadable(() => this.api.detail(this.id));
}
