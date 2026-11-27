/** PH-03 Dispense: patient header, prescription table, doctor remarks; Mark as Delivered (confirm). */
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { filter, finalize, switchMap } from 'rxjs';
import type { DeliverResult, StockWarning } from '@contracts';
import { CasesApi, DispensingApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import { formatDate, formatDateTime } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog';
import { GenderAvatarComponent } from '@shared/ui/display.components';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { ToastService } from '@shared/ui/toast.service';

@Component({
  selector: 'app-dispense',
  imports: [
    MatButtonModule,
    GenderAvatarComponent,
    StatusBadgeComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dispense.component.html',
})
export class DispenseComponent implements OnInit {
  private readonly cases = inject(CasesApi);
  private readonly dispensing = inject(DispensingApi);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  readonly caseId = input.required<string>();
  protected readonly detail = injectLoadable(() => this.cases.detail(this.caseId()), {
    immediate: false,
  });
  protected readonly isDelivering = signal(false);
  protected readonly warnings = signal<StockWarning[]>([]);
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');
  protected readonly dateTime = formatDateTime;

  ngOnInit(): void {
    this.detail.load();
  }

  protected deliver(): void {
    this.confirm
      .confirm({
        title: 'Mark as delivered?',
        message:
          'Confirm that all prescribed medicines were handed to the patient. Your stock will be reduced.',
        confirmLabel: 'Mark as Delivered',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.isDelivering.set(true);
          return this.dispensing
            .deliver(this.caseId())
            .pipe(finalize(() => this.isDelivering.set(false)));
        }),
      )
      .subscribe({ next: (r) => this.onDelivered(r), error: (e: unknown) => this.onError(e) });
  }

  private onDelivered(result: DeliverResult): void {
    this.warnings.set(result.stockWarnings);
    this.toast.success('Medicines marked as delivered');
    this.detail.load();
  }

  private onError(e: unknown): void {
    const err = toApiError(e);
    this.toast.error(err.message);
    if (err.code === 'INVALID_STATE') this.detail.load();
  }
}
