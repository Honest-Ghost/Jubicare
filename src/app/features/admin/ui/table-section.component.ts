/**
 * A titled table card inside a page (h2 + optional filters + DataTable + paginator) — used where a
 * page holds several tables (AD-07/AD-10/AD-13). Composes the shared FilterBar and DataTable.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { PAGINATION } from '@contracts';
import type { PagedList } from '@shared/data/paged-list';
import { DataTableComponent } from '@shared/ui/data-table.component';
import { FilterBarComponent, type FilterField } from '@shared/ui/filter-bar.component';
import type { TableColumn } from '@shared/ui/table.types';

@Component({
  selector: 'app-table-section',
  imports: [DataTableComponent, FilterBarComponent, MatPaginatorModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card overflow-hidden" [attr.aria-label]="title()">
      <h2 class="px-4 pt-4 text-base font-semibold text-ink-900">
        {{ title() }} <span class="font-normal text-ink-600">( Total : {{ list().total() }} )</span>
      </h2>
      @if (filters().length) {
        <app-filter-bar
          class="block p-2"
          [fields]="filters()"
          [value]="list().filters()"
          (applied)="list().applyFilters($event)"
          (cleared)="list().reset()"
        />
      }
      <app-data-table
        [caption]="title()"
        [columns]="columns()"
        [rows]="list().items()"
        [status]="list().status()"
        [error]="list().error()"
        [trackBy]="trackBy()"
        (retry)="list().load()"
      />
      <mat-paginator
        [length]="list().total()"
        [pageIndex]="list().page() - 1"
        [pageSize]="list().pageSize()"
        [pageSizeOptions]="sizes"
        (page)="onPage($event)"
        [attr.aria-label]="title() + ' pages'"
      />
    </section>
  `,
})
export class TableSectionComponent<T> {
  protected readonly sizes = [...PAGINATION.PAGE_SIZE_OPTIONS];
  readonly title = input.required<string>();
  readonly list = input.required<PagedList<T>>();
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly filters = input<readonly FilterField[]>([]);
  readonly trackBy = input.required<(row: T) => string>();

  protected onPage(e: PageEvent): void {
    this.list().setPage(e.pageIndex + 1, e.pageSize);
  }
}
