/**
 * Data-table page pattern (05 §3): header with total → filter card → table card → footer with
 * Export (left) and page size + paginator (right). Drives everything from one PagedList.
 */
import { ChangeDetectionStrategy, Component, contentChildren, input, output } from '@angular/core';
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
    <app-page-header [title]="title()" [total]="list().total()" [crumbs]="crumbs()"
      ><ng-content select="[pageActions]"
    /></app-page-header>
    @if (filters().length) {
      <app-filter-bar
        class="mb-4 block"
        [fields]="filters()"
        [value]="list().filters()"
        (applied)="list().applyFilters($event)"
        (cleared)="list().reset()"
      />
    }
    <ng-content select="[beforeTable]" />
    <section class="card overflow-hidden">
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
        class="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-1"
      >
        <div>
          @if (exportName()) {
            <button
              mat-stroked-button
              type="button"
              [disabled]="list().isExporting() || list().total() === 0"
              (click)="list().exportCsv(exportName() ?? 'export.csv')"
            >
              <svg [lucideIcon]="downloadIcon" [size]="16" class="mr-1 inline"></svg
              >{{ list().isExporting() ? 'Exporting…' : 'Export' }}
            </button>
          }
        </div>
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

  protected onPage(e: PageEvent): void {
    this.list().setPage(e.pageIndex + 1, e.pageSize);
  }
}
