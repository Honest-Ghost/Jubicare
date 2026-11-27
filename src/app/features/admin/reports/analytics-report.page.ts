/**
 * One page for every analytics report: filters (location + period) → summary → chart →
 * ranked table with share → CSV export / print. Report definition comes from the catalogue.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { LucideDownload, LucideDynamicIcon, LucidePrinter } from '@lucide/angular';
import { of } from 'rxjs';
import type { ChartData } from '@contracts';
import { DashboardApi } from '@core/api/operations.api';
import { PATHS } from '@core/config/app-paths';
import { saveBlob } from '@core/util/download';
import { isoDate } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { ChartCardComponent } from '@shared/ui/chart-card.component';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { EmptyStateComponent } from '@shared/ui/states.component';
import { DashboardFiltersComponent } from '../dashboard/dashboard-filters.component';
import { rangeLabel, type DashboardFilters } from '../dashboard/dashboard-query';
import { AdminChartComponent } from '../ui/admin-chart.component';
import { findReport, REPORTS_BASE } from './report-catalog';
import { reportCsv, toReportTable } from './report-table';

@Component({
  selector: 'app-analytics-report-page',
  imports: [
    MatButtonModule,
    RouterLink,
    LucideDynamicIcon,
    PageHeaderComponent,
    DashboardFiltersComponent,
    ChartCardComponent,
    AdminChartComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './analytics-report.page.html',
  styleUrl: './analytics-report.page.scss',
})
export class AnalyticsReportPage {
  private readonly api = inject(DashboardApi);
  /** Route param (withComponentInputBinding). */
  readonly slug = input.required<string>();
  protected readonly report = computed(() => findReport(this.slug()));
  protected readonly filters = signal<DashboardFilters>(DashboardFiltersComponent.defaults());
  protected readonly icons = { download: LucideDownload, print: LucidePrinter };
  protected readonly hub = REPORTS_BASE;
  protected readonly crumbs = computed(() => [
    { label: 'Dashboard', link: PATHS.admin.dashboard },
    { label: 'Reports', link: REPORTS_BASE },
    { label: this.report()?.title ?? 'Report' },
  ]);

  protected readonly data = injectLoadable(
    () => {
      const r = this.report();
      return r ? this.api.chart(r.chartKey, { ...this.filters() }) : of(null);
    },
    { immediate: false },
  );
  protected readonly table = computed(() => {
    const d = this.data.data();
    const r = this.report();
    return d && r ? toReportTable(d, r.ranked) : null;
  });
  /** Chart input: location rows are reshaped into a single series. */
  protected readonly chartData = computed((): ChartData | null => {
    const t = this.table();
    if (!t) return null;
    const top = t.rows.slice(0, 15);
    return {
      total: t.total,
      labels: top.map((r) => r.label),
      series: t.series.map((name, i) => ({ name, data: top.map((r) => r.values[i] ?? 0) })),
    };
  });
  /** Share bars scale to the largest row so small shares stay comparable. */
  protected readonly maxShare = computed(() =>
    Math.max(1, ...(this.table()?.rows.map((r) => r.share) ?? [0])),
  );
  protected readonly period = computed(() => rangeLabel(this.filters()));
  protected readonly leader = computed(() => {
    const r = this.report();
    const t = this.table();
    return r?.ranked && t?.rows[0]?.total ? t.rows[0] : null;
  });

  constructor() {
    effect(() => {
      this.report();
      this.filters();
      this.data.load();
    });
  }

  protected exportCsv(): void {
    const t = this.table();
    const r = this.report();
    if (!t || !r) return;
    const stamp = isoDate(new Date()).replaceAll('-', '');
    saveBlob(
      new Blob([reportCsv(t, r.dimension)], { type: 'text/csv;charset=utf-8' }),
      `${r.slug}-${stamp}.csv`,
    );
  }

  protected print(): void {
    globalThis.print();
  }
}
