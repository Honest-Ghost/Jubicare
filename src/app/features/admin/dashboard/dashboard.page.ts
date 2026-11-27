/** AD-01 Dashboard: filters, 7 KPI tiles, Today's Snapshot, independent chart cards (@defer on viewport). */
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import {
  LucideActivity,
  LucideBaby,
  LucideBus,
  LucideCalendarCheck,
  LucideMap,
  LucideMapPinned,
  LucideStethoscope,
  LucideUsers,
} from '@lucide/angular';
import type { ChartKey } from '@contracts';
import { DashboardApi } from '@core/api/operations.api';
import { formatDateTime } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { SkeletonComponent } from '@shared/ui/states.component';
import { StatTileComponent } from '@shared/ui/tiles.component';
import type { AdminChartKind } from '../ui/admin-chart.component';
import { ChartPanelComponent } from './chart-panel.component';
import { DashboardFiltersComponent } from './dashboard-filters.component';
import type { DashboardFilters } from './dashboard-query';

interface ChartSpec {
  readonly key: ChartKey;
  readonly title: string;
  readonly kind: AdminChartKind;
  readonly span: string;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    PageHeaderComponent,
    DashboardFiltersComponent,
    StatTileComponent,
    ChartPanelComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  private readonly api = inject(DashboardApi);
  protected readonly filters = signal<DashboardFilters>(DashboardFiltersComponent.defaults());
  protected readonly summary = injectLoadable(() => this.api.summary({ ...this.filters() }), {
    immediate: false,
  });
  protected readonly fmtTime = formatDateTime;
  protected readonly i = {
    states: LucideMap,
    districts: LucideMapPinned,
    mmu: LucideBus,
    doctors: LucideStethoscope,
    appointments: LucideCalendarCheck,
    activity: LucideActivity,
    pregnant: LucideBaby,
    patients: LucideUsers,
  };
  protected readonly charts: readonly ChartSpec[] = [
    { key: 'gender', title: 'Gender-wise', kind: 'pie', span: 'lg:col-span-5' },
    { key: 'age', title: 'Age-wise', kind: 'stacked', span: 'lg:col-span-7' },
    { key: 'location', title: 'Location-wise', kind: 'bar', span: 'lg:col-span-5' },
    {
      key: 'last-7-days',
      title: 'Last 7-days Total Patient',
      kind: 'grouped',
      span: 'lg:col-span-7',
    },
    { key: 'pregnant', title: 'Pregnant Women', kind: 'bar', span: 'lg:col-span-4' },
    {
      key: 'pregnant-trimester',
      title: 'Pregnant Women by Trimester',
      kind: 'pie',
      span: 'lg:col-span-4',
    },
    {
      key: 'pregnant-call-status',
      title: 'Call Status of Pregnant Women',
      kind: 'pie',
      span: 'lg:col-span-4',
    },
    { key: 'disease', title: 'Disease-wise', kind: 'bar', span: 'lg:col-span-6' },
    { key: 'doctor', title: 'Doctor-wise', kind: 'horizontal', span: 'lg:col-span-6' },
  ];

  constructor() {
    effect(() => {
      this.filters();
      this.summary.load();
    });
  }
}
