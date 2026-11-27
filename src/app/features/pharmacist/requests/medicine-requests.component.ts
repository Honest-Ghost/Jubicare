/** PH-05 Medicine Requests: create a request and track own requests (A-02, A-18). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import type { MedicineRequestRow } from '@contracts';
import { MedicineRequestsApi } from '@core/api/care.api';
import { formatDate } from '@core/util/date';
import { injectPagedList, type FilterValues } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';
import { RequestDetailDialogComponent } from './request-detail.dialog';
import { RequestFormComponent } from './request-form.component';

@Component({
  selector: 'app-medicine-requests',
  imports: [RequestFormComponent, SearchListComponent, CellDefDirective, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-request-form class="mb-4 block" (created)="list.load()" />
    <h2 class="mb-2 text-[15px] font-semibold text-ink-900">My Requests</h2>
    <app-search-list
      [list]="list"
      label="My medicine requests"
      [trackBy]="trackBy"
      [searchable]="false"
      emptyTitle="No requests yet"
      emptyHint="Use New Medicine Request above."
    >
      <ng-template appCell="row" let-row>
        <button
          type="button"
          class="card flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left hover:shadow-md"
          (click)="open(asRow(row))"
        >
          <span class="flex-1">
            <span class="block font-semibold text-ink-900">{{ asRow(row).code }}</span>
            <span class="block text-sm text-ink-600"
              >{{ date(asRow(row).requestedAt) }} · {{ asRow(row).itemCount }} item{{
                asRow(row).itemCount === 1 ? '' : 's'
              }}</span
            >
          </span>
          <app-status-badge [status]="asRow(row).status" />
        </button>
      </ng-template>
    </app-search-list>
  `,
})
export class MedicineRequestsComponent {
  private readonly api = inject(MedicineRequestsApi);
  private readonly dialog = inject(MatDialog);
  protected readonly list = injectPagedList<MedicineRequestRow, FilterValues>({
    fetch: (q) => this.api.list(q),
    defaults: {},
    append: true,
    syncUrl: false,
  });
  protected readonly trackBy = (r: MedicineRequestRow) => r.id;
  protected readonly date = (d: string) => formatDate(d, 'PROFILE');
  protected asRow(row: unknown): MedicineRequestRow {
    return row as MedicineRequestRow;
  }

  protected open(row: MedicineRequestRow): void {
    this.dialog
      .open(RequestDetailDialogComponent, { data: row.id, width: '520px', maxWidth: '94vw' })
      .afterClosed()
      .subscribe((changed) => changed && this.list.load());
  }
}
