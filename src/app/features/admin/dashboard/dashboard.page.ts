/**
 * AD-01 Dashboard (redesign): greeting + range controls, hero KPIs with change vs previous
 * period and 7-day sparkline, trend + “needs attention”, programme reach, analytics grid.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  LucideDynamicIcon,
  LucideActivity,
  LucideBaby,
  LucideBus,
  LucideCalendarCheck,
  LucideMap,
  LucideMapPin,
  LucideMapPinned,
  LucideStethoscope,
  LucideUsers,
} from '@lucide/angular';
import { of } from 'rxjs';
import type { ChartData, ChartKey } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { DashboardApi } from '@core/api/operations.api';
import { formatDateTime } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { KpiCardComponent } from '@shared/ui/kpi-card.component';
import { SkeletonComponent } from '@shared/ui/states.component';
import type { AdminChartKind } from '../ui/admin-chart.component';
import { AttentionPanelComponent } from './attention-panel.component';
import { ChartPanelComponent } from './chart-panel.component';
import { DashboardFiltersComponent } from './dashboard-filters.component';
import { percentChange, previousRange, rangeLabel, type DashboardFilters } from './dashboard-query';

interface ChartSpec {
  readonly key: ChartKey;
  readonly title: string;
  readonly kind: AdminChartKind;
  readonly span: string;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    DashboardFiltersComponent,
    KpiCardComponent,
    AttentionPanelComponent,
    ChartPanelComponent,
    SkeletonComponent,
    LucideDynamicIcon,
  ],
  styles: `
    .reach {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px 24px;
      @media (min-width: 768px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      @media (min-width: 1280px) {
        grid-template-columns: repeat(6, minmax(0, 1fr));
      }
      > div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      @media (min-width: 1280px) {
        > div + div {
          border-left: 1px solid var(--border);
          padding-left: 24px;
        }
      }
    }
    dt {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-400);
    }
    dd {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: var(--text-900);
      font-variant-numeric: tabular-nums;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthStore);
  protected readonly filters = signal<DashboardFilters>(DashboardFiltersComponent.defaults());
  protected readonly summary = injectLoadable(() => this.api.summary({ ...this.filters() }), {
    immediate: false,
  });
  /** Same summary for the preceding equal-length period → KPI deltas. */
  protected readonly previous = injectLoadable(
    () => {
      const prev = previousRange(this.filters());
      return prev ? this.api.summary({ ...prev }) : of(null);
    },
    { immediate: false },
  );
  /** Daily totals for the last 7 days → appointment sparkline. */
  protected readonly week = injectLoadable(
    () => this.api.chart('last-7-days', { ...this.filters() }),
    { immediate: false },
  );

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
    location: LucideMapPin,
  };

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const first = (this.auth.user()?.name ?? '').split(' ')[0];
    return first ? `${part}, ${first}` : part;
  });
  protected readonly period = computed(() => rangeLabel(this.filters()));
  protected readonly delta = (key: 'appointments' | 'campActivities' | 'pregnantWomen') =>
    computed(() => {
      const cur = this.summary.data()?.[key];
      return cur === undefined ? null : percentChange(cur, this.previous.data()?.[key]);
    });
  protected readonly deltas = {
    appointments: this.delta('appointments'),
    campActivities: this.delta('campActivities'),
    pregnantWomen: this.delta('pregnantWomen'),
  };
  protected readonly spark = computed(() => {
    const d = this.week.data() as ChartData | null;
    if (!d || !('series' in d)) return [];
    return d.labels.map((_, idx) => d.series.reduce((sum, s) => sum + (s.data[idx] ?? 0), 0));
  });

  protected readonly trend: ChartSpec = {
    key: 'last-7-days',
    title: 'Patients — last 7 days',
    kind: 'grouped',
    span: '',
  };
  protected readonly charts: readonly ChartSpec[] = [
    { key: 'gender', title: 'Gender split', kind: 'pie', span: 'lg:col-span-4' },
    { key: 'age', title: 'Age groups', kind: 'stacked', span: 'lg:col-span-8' },
    { key: 'disease', title: 'Top diseases', kind: 'bar', span: 'lg:col-span-7' },
    { key: 'location', title: 'Patients by location', kind: 'bar', span: 'lg:col-span-5' },
    { key: 'doctor', title: 'Patients by doctor', kind: 'horizontal', span: 'lg:col-span-6' },
    { key: 'pregnant', title: 'Pregnant women', kind: 'bar', span: 'lg:col-span-6' },
    { key: 'pregnant-trimester', title: 'Trimester split', kind: 'pie', span: 'lg:col-span-6' },
    {
      key: 'pregnant-call-status',
      title: 'Follow-up call status',
      kind: 'pie',
      span: 'lg:col-span-6',
    },
  ];

  constructor() {
    effect(() => {
      this.filters();
      this.summary.load();
      this.previous.load();
      this.week.load();
    });
  }
}
