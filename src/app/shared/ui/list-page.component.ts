/**
 * Data-table page pattern (05 §3, redesigned): header (count pill, Export + primary action) →
 * one card with filter toolbar, table and “Showing x–y of N” + paginator. Driven by one PagedList.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  input,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, type PageEvent } from '@angular/material/paginator';
import { LucideDownload, LucideDynamicIcon } from '@lucide/angular';
import { PAGINATION } from '@contracts';
import type { PagedList } from '../data/paged-list';
import { CellDefDirective } from './cell-def.directive';
import { DataTableComponent } from './data-table.component';
import { FilterBarComponent, type FilterField } from './filter-bar.component';
import { PageHeaderComponent, type Crumb } from './page-header.component';
import type { RowAction, RowActionEvent, TableColumn } from './table.types';

@Component({
  selector: 'app-list-page',
  imports: [
    PageHeaderComponent,
    FilterBarComponent,
    DataTableComponent,
    MatPaginatorModule,
    MatButtonModule,
    LucideDynamicIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [title]="title()" [total]="totalShown()" [crumbs]="crumbs()">
      @if (exportName()) {
        <button
          mat-stroked-button
          type="button"
          [disabled]="list().isExporting() || list().total() === 0"
          (click)="list().exportCsv(exportName() ?? 'export.csv')"
        >
          <svg [lucideIcon]="downloadIcon" [size]="16" aria-hidden="true"></svg
          >{{ list().isExporting() ? 'Exporting…' : 'Export' }}
        </button>
      }
      <ng-content select="[pageActions]" />
    </app-page-header>
    <ng-content select="[beforeTable]" />
    <!-- One surface: filter toolbar → table → pagination footer. -->
    <section class="card overflow-hidden">
      @if (filters().length) {
        <app-filter-bar
          [embedded]="true"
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
        [actions]="actions()"
        [status]="list().status()"
        [error]="list().error()"
        [trackBy]="trackBy()"
        (action)="action.emit($event)"
        [cellTemplates]="cells()"
        (retry)="list().load()"
      />
      <footer
        class="flex flex-wrap items-center justify-between gap-2 border-t border-line py-1 pl-4 pr-2"
      >
        <span class="text-[13px] text-ink-400">{{ range() }}</span>
        <mat-paginator
          [length]="list().total()"
          [pageIndex]="list().page() - 1"
          [pageSize]="list().pageSize()"
          [pageSizeOptions]="pageSizes"
          [showFirstLastButtons]="true"
          (page)="onPage($event)"
          aria-label="Select page"
        />
      </footer>
    </section>
  `,
})
export class ListPageComponent<T> {
  protected readonly downloadIcon = LucideDownload;
  protected readonly pageSizes = [...PAGINATION.PAGE_SIZE_OPTIONS];
  readonly title = input.required<string>();
  readonly crumbs = input<readonly Crumb[]>([]);
  readonly list = input.required<PagedList<T>>();
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly filters = input<readonly FilterField[]>([]);
  readonly actions = input<readonly RowAction<T>[]>([]);
  readonly trackBy = input.required<(row: T) => string>();
  /** Set to enable the CSV Export button (filename fallback). */
  readonly exportName = input<string>();
  readonly action = output<RowActionEvent<T>>();
  protected readonly cells = contentChildren(CellDefDirective);
  /** Hide the count pill until the first page has loaded (avoids a flash of “0”). */
  protected readonly totalShown = computed(() => {
    const l = this.list();
    return l.status() === 'loading' && !l.items().length ? undefined : l.total();
  });
  /** “Showing 11–20 of 595”. */
  protected readonly range = computed(() => {
    const l = this.list();
    const total = l.total();
    if (l.status() === 'loading' && !l.items().length) return 'Loading…';
    if (!total) return 'No results';
    const start = (l.page() - 1) * l.pageSize() + 1;
    const end = Math.min(l.page() * l.pageSize(), total);
    return `Showing ${start}–${end} of ${total.toLocaleString('en-IN')}`;
  });

  protected onPage(e: PageEvent): void {
    this.list().setPage(e.pageIndex + 1, e.pageSize);
  }
}
