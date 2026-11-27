/** AD-17 Medicine Log: status tabs with live counts, dispatch (confirm), revert one step (danger confirm). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { LucideEye, LucideSend, LucideUndo2 } from '@lucide/angular';
import {
  MEDICINE_REQUEST_STATUSES,
  MEDICINE_REQUEST_STATUS_LABELS,
  type MedicineRequestRow,
  type MedicineRequestStatus,
} from '@contracts';
import { MedicineRequestsApi, type MedicineRequestMeta } from '@core/api/care.api';
import { formatDate } from '@core/util/date';
import { injectPagedList } from '@shared/data/paged-list';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { ListPageComponent } from '@shared/ui/list-page.component';
import type { RowAction, RowActionEvent, TableColumn } from '@shared/ui/table.types';
import { ToastService } from '@shared/ui/toast.service';
import type { Observable } from 'rxjs';
import { crumbs } from '../ui/admin-crumbs';
import { RequestDetailDialog } from './request-detail.dialog';

type Filters = Record<'status' | 'stateId' | 'districtId' | 'q', string>;

@Component({
  selector: 'app-medicine-log-page',
  imports: [ListPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './medicine-log.page.html',
  styleUrl: './medicine-log.page.scss',
})
export class MedicineLogPage {
  private readonly api = inject(MedicineRequestsApi);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  protected readonly crumbs = crumbs({ label: 'Medicine Inventory' }, { label: 'Medicine Log' });
  protected readonly statuses = MEDICINE_REQUEST_STATUSES;
  protected readonly labels = MEDICINE_REQUEST_STATUS_LABELS;
  protected readonly columns: TableColumn<MedicineRequestRow>[] = [
    { key: 'user', header: 'User Name', cell: (r) => r.requestedByName, primary: true },
    { key: 'code', header: 'Unique Code', cell: (r) => r.code },
    { key: 'state', header: 'State', cell: (r) => r.stateName },
    { key: 'district', header: 'District', cell: (r) => r.districtName },
    { key: 'date', header: 'Date', cell: (r) => formatDate(r.requestedAt) },
    { key: 'status', header: 'Status', badge: (r) => r.status },
  ];
  protected readonly actions: RowAction<MedicineRequestRow>[] = [
    { id: 'view', label: 'View items', icon: LucideEye },
    {
      id: 'dispatch',
      label: 'Dispatch',
      icon: LucideSend,
      visible: (r) => r.status === 'REQUESTED',
    },
    {
      id: 'revert',
      label: 'Revert one step',
      icon: LucideUndo2,
      visible: (r) => r.status !== 'REQUESTED',
      danger: true,
    },
  ];
  protected readonly filters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId'] },
    { kind: 'text', key: 'q', label: 'Search' },
  ];
  protected readonly trackBy = (r: MedicineRequestRow) => r.id;
  protected readonly list = injectPagedList<MedicineRequestRow, Filters, MedicineRequestMeta>({
    fetch: (q) => this.api.list(q),
    exportCsv: (q) => this.api.export(q),
    defaults: { status: 'REQUESTED', stateId: '', districtId: '', q: '' },
  });
  protected readonly counts = computed(() => this.list.meta()?.counts ?? null);
  protected readonly activeStatus = computed(
    () => this.list.filters().status as MedicineRequestStatus,
  );

  protected countOf(s: MedicineRequestStatus): number | string {
    const c = this.counts();
    return c ? c[s.toLowerCase() as keyof typeof c] : '…';
  }

  protected selectTab(s: MedicineRequestStatus): void {
    this.list.applyFilters({ status: s });
  }

  protected onAction(e: RowActionEvent<MedicineRequestRow>): void {
    if (e.id === 'view')
      this.dialog.open(RequestDetailDialog, { data: e.row.id, width: '520px', maxWidth: '94vw' });
    if (e.id === 'dispatch')
      this.run(
        e.row,
        'Dispatch request?',
        `Request ${e.row.code} will be marked as dispatched.`,
        false,
        () => this.api.transition(e.row.id, 'DISPATCHED'),
      );
    if (e.id === 'revert')
      this.run(
        e.row,
        'Revert request?',
        `Request ${e.row.code} will move back one step. A history entry is recorded.`,
        true,
        () => this.api.revert(e.row.id),
      );
  }

  private run(
    row: MedicineRequestRow,
    title: string,
    message: string,
    danger: boolean,
    action: () => Observable<unknown>,
  ): void {
    this.confirm
      .confirm({ title, message, danger, confirmLabel: danger ? 'Revert' : 'Dispatch' })
      .subscribe((ok) => {
        if (!ok) return;
        action().subscribe({
          next: () => {
            this.toast.success(`Request ${row.code} updated`);
            this.list.load();
          },
          error: (err: { message: string }) => this.toast.error(err.message),
        });
      });
  }
}
