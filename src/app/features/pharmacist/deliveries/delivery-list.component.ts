/** PH-02 Pending Delivery and PH-06 filtered lists (one component; status from URL or route data). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import type { DispensingRow } from '@contracts';
import { DispensingApi } from '@core/api/care.api';
import { injectPagedList, type FilterValues } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { DeliveryRowComponent } from '../ui/delivery-row.component';

@Component({
  selector: 'app-delivery-list',
  imports: [SearchListComponent, CellDefDirective, DeliveryRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-search-list
      [list]="list"
      label="Deliveries"
      [trackBy]="trackBy"
      placeholder="Search by patient name"
      emptyTitle="No deliveries found"
    >
      <ng-template appCell="row" let-row><app-delivery-row [row]="asRow(row)" /></ng-template>
    </app-search-list>
  `,
})
export class DeliveryListComponent {
  private readonly api = inject(DispensingApi);
  private readonly defaultStatus =
    (inject(ActivatedRoute).snapshot.data['status'] as string | undefined) ?? 'PENDING';
  protected readonly list = injectPagedList<DispensingRow, FilterValues>({
    fetch: (q) => this.api.list(q),
    defaults: { q: '', status: this.defaultStatus },
    append: true,
  });
  protected readonly trackBy = (r: DispensingRow) => r.caseId;
  protected asRow(row: unknown): DispensingRow {
    return row as DispensingRow;
  }
}
