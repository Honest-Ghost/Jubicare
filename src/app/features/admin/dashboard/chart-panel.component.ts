/** One dashboard chart card: loads its own chart key whenever the filters change (independent skeleton/error). */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import type { ChartData, ChartKey, ChartResponse, LocationChart } from '@contracts';
import { DashboardApi } from '@core/api/operations.api';
import { injectLoadable } from '@shared/data/loadable';
import { ChartCardComponent } from '@shared/ui/chart-card.component';
import { AdminChartComponent, type AdminChartKind } from '../ui/admin-chart.component';
import type { DashboardFilters } from './dashboard-query';

const isLocation = (r: ChartResponse): r is LocationChart => 'rows' in r;

@Component({
  selector: 'app-chart-panel',
  imports: [ChartCardComponent, AdminChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-chart-card
      [title]="title()"
      [total]="chart.data()?.total ?? null"
      [status]="chart.status()"
      [error]="chart.error()"
      [isEmpty]="isEmpty()"
      (retry)="chart.load()"
    >
      @if (table(); as t) {
        <div class="max-h-[260px] overflow-auto">
          <table class="w-full text-sm">
            <caption class="sr-only">
              {{
                title()
              }}
            </caption>
            <thead class="sticky top-0 bg-white">
              <tr class="text-left text-ink-600">
                <th scope="col" class="py-1.5">Location</th>
                <th scope="col" class="py-1.5 text-right">Patient Count</th>
              </tr>
            </thead>
            <tbody>
              @for (r of t.rows; track r.location) {
                <tr class="border-t border-line">
                  <td class="py-1.5">{{ r.location }}</td>
                  <td class="py-1.5 text-right font-medium">{{ r.count }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (series(); as s) {
        <app-admin-chart [data]="s" [kind]="kind()" [label]="title()" />
      }
    </app-chart-card>
  `,
})
export class ChartPanelComponent {
  private readonly api = inject(DashboardApi);
  readonly key = input.required<ChartKey>();
  readonly title = input.required<string>();
  readonly kind = input<AdminChartKind>('bar');
  readonly filters = input.required<DashboardFilters>();
  protected readonly chart = injectLoadable(
    () => this.api.chart(this.key(), { ...this.filters() }),
    { immediate: false },
  );
  protected readonly table = computed(() => {
    const d = this.chart.data();
    return d && isLocation(d) ? d : null;
  });
  protected readonly series = computed((): ChartData | null => {
    const d = this.chart.data();
    return d && !isLocation(d) ? d : null;
  });
  protected readonly isEmpty = computed(() => {
    const d = this.chart.data();
    if (!d) return false;
    return isLocation(d)
      ? d.rows.length === 0
      : d.series.every((s) => s.data.every((n) => n === 0));
  });

  constructor() {
    effect(() => {
      this.filters();
      this.chart.load();
    });
  }
}
