/**
 * One chart component for every dashboard chart: maps contract ChartData → Chart.js config with
 * token colours, rounded bars, legend bottom, aria summary, no animation for reduced motion (05 §5).
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ChartConfiguration, ChartType } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartData } from '@contracts';

export type AdminChartKind = 'pie' | 'bar' | 'stacked' | 'horizontal' | 'grouped';

const SERIES_COLORS: Readonly<Record<string, string>> = {
  Male: '#3FC1F2',
  Female: '#FFB3C7',
  Other: '#B8C4D6',
};
const PALETTE = [
  '#0B4F9E',
  '#3FC1F2',
  '#FFB3C7',
  '#16A34A',
  '#F59E0B',
  '#B8C4D6',
  '#0284C7',
  '#7C3AED',
  '#DC2626',
  '#0A3F7F',
];
const reducedMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

@Component({
  selector: 'app-admin-chart',
  imports: [BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="relative h-[260px]">
    <canvas
      baseChart
      role="img"
      [attr.aria-label]="summary()"
      [type]="type()"
      [data]="config().data"
      [options]="config().options"
    ></canvas>
  </div>`,
})
export class AdminChartComponent {
  readonly data = input.required<ChartData>();
  readonly kind = input<AdminChartKind>('bar');
  readonly label = input.required<string>();

  protected readonly type = computed<ChartType>(() => (this.kind() === 'pie' ? 'pie' : 'bar'));

  protected readonly summary = computed(() => {
    const d = this.data();
    const parts = d.labels.map((l, i) => `${l}: ${d.series.map((s) => s.data[i] ?? 0).join('/')}`);
    return `${this.label()}. ${parts.join(', ')}`;
  });

  protected readonly config = computed((): ChartConfiguration => {
    const d = this.data();
    const isPie = this.kind() === 'pie';
    const datasets = d.series.map((s, i) => ({
      label: s.name,
      data: s.data,
      backgroundColor: isPie
        ? d.labels.map((l, j) => SERIES_COLORS[l] ?? PALETTE[j % PALETTE.length])
        : (SERIES_COLORS[s.name] ?? PALETTE[i % PALETTE.length]),
      borderRadius: isPie ? 0 : 6,
      borderWidth: isPie ? 2 : 0,
      borderColor: '#fff',
      maxBarThickness: 36,
    }));
    return {
      type: this.type(),
      data: { labels: d.labels, datasets },
      options: this.options(isPie),
    } as ChartConfiguration;
  });

  private options(isPie: boolean): ChartConfiguration['options'] {
    const stacked = this.kind() === 'stacked';
    const grid = { color: '#EEF2F7' };
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: reducedMotion() ? false : { duration: 400 },
      indexAxis: this.kind() === 'horizontal' ? 'y' : 'x',
      plugins: {
        legend: {
          display: isPie || this.data().series.length > 1,
          position: 'bottom',
          labels: { usePointStyle: true, boxWidth: 8 },
        },
        tooltip: { intersect: false },
      },
      scales: isPie
        ? {}
        : {
            x: { stacked, grid: { display: false } },
            y: { stacked, grid, beginAtZero: true, ticks: { precision: 0 } },
          },
    };
  }
}
