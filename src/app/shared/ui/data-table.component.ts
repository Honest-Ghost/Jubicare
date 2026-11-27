/**
 * The single data table (05 §4): real <table> semantics on wide screens, stacked cards < 768 px,
 * skeleton rows while loading, empty and error states, icon row actions with tooltips.
 */
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  input,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { LucideDynamicIcon } from '@lucide/angular';
import type { ApiError } from '@core/api/api-error';
import type { LoadStatus } from '../data/loadable';
import { injectMediaQuery, MQ } from './breakpoints';
import { CellDefDirective } from './cell-def.directive';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent } from './states.component';
import { StatusBadgeComponent } from './status-badge.component';
import type { RowAction, RowActionEvent, TableColumn } from './table.types';

@Component({
  selector: 'app-data-table',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    MatButtonModule,
    MatTooltipModule,
    LucideDynamicIcon,
    StatusBadgeComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T> {
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly actions = input<readonly RowAction<T>[]>([]);
  readonly status = input<LoadStatus>('success');
  readonly error = input<ApiError | null>(null);
  readonly trackBy = input<(row: T) => string>((row) => JSON.stringify(row));
  readonly caption = input.required<string>();
  readonly emptyTitle = input('No data found!');
  readonly emptyHint = input('Try changing or resetting the filters.');
  /** Cell templates declared by a wrapping component (e.g. ListPage) that projects them through. */
  readonly cellTemplates = input<readonly CellDefDirective[]>([]);
  readonly action = output<RowActionEvent<T>>();
  readonly retry = output<void>();

  protected readonly cellDefs = contentChildren(CellDefDirective);
  protected readonly isCardMode = injectMediaQuery(MQ.BELOW_TABLE);
  protected readonly titleColumn = computed(
    () => this.columns().find((c) => c.primary) ?? this.columns()[0],
  );
  protected readonly detailColumns = computed(() =>
    this.columns().filter((c) => c !== this.titleColumn()),
  );
  protected readonly isInitialLoad = computed(
    () => this.status() === 'loading' && this.rows().length === 0,
  );

  protected templateFor(key: string) {
    return (
      [...this.cellDefs(), ...this.cellTemplates()].find((d) => d.key() === key)?.template ?? null
    );
  }

  protected visibleActions(row: T): readonly RowAction<T>[] {
    return this.actions().filter((a) => !a.visible || a.visible(row));
  }

  protected text(col: TableColumn<T>, row: T): string {
    const v = col.cell?.(row);
    return v === null || v === undefined || v === '' ? '—' : String(v);
  }

  /** “Dr. Aarti Banerjee” → “AB” (titles skipped). */
  protected initials(name: string): string {
    return name
      .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
  }
}
