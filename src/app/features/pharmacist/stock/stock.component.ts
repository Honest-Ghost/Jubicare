/** PH-04 Medicine Stock: searchable list with inline edit (no batches/expiry — not in original). */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { StockRow } from '@contracts';
import { DispensingApi } from '@core/api/care.api';
import { injectPagedList, type FilterValues } from '@shared/data/paged-list';
import { CellDefDirective } from '@shared/ui/cell-def.directive';
import { SearchListComponent } from '@shared/ui/search-list.component';
import { StockRowComponent } from './stock-row.component';

@Component({
  selector: 'app-stock',
  imports: [SearchListComponent, CellDefDirective, StockRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-search-list
      [list]="list"
      label="Medicine stock"
      [trackBy]="trackBy"
      placeholder="Search medicine"
      emptyTitle="No medicines found"
    >
      <ng-template appCell="row" let-row><app-stock-row [row]="asRow(row)" /></ng-template>
    </app-search-list>
  `,
})
export class StockComponent {
  private readonly api = inject(DispensingApi);
  protected readonly list = injectPagedList<StockRow, FilterValues>({
    fetch: (q) => this.api.stock(q),
    defaults: { q: '' },
    append: true,
    pageSize: 50,
  });
  protected readonly trackBy = (r: StockRow) => r.medicineId;
  protected asRow(row: unknown): StockRow {
    return row as StockRow;
  }
}
