/**
 * One chart component for every dashboard chart: maps contract ChartData → Chart.js config with
 * token colours, rounded bars, legend bottom, aria summary, no animation for reduced motion (05 §5).
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ChartConfiguration, ChartType } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartData } from '@contracts';

export type AdminChartKind = 'pie' | 'bar' | 'stacked' | 'horizontal' | 'grouped';

/** Refined, accessible palette (redesign): brand blue, rose, slate + muted categorical hues. */
const SERIES_COLORS: Readonly<Record<string, string>> = {
  Male: '#2F6FD0',
  Female: '#E0729A',
  Other: '#A7B3C6',
};
const PALETTE = [
  '#2F6FD0',
  '#14A38B',
  '#E0729A',
  '#E3A23B',
  '#7A8CB5',
  '#4FB3E0',
  '#B76DC9',
  '#5BAE6B',
  '#D9644A',
  '#0B4F9E',
];
const FONT = { family: 'Inter Variable', size: 11 } as const;
const TICKS = { color: '#6B7A90', font: FONT } as const;
const LEGEND_LABELS = {
  usePointStyle: true,
  pointStyle: 'circle',
  boxWidth: 7,
  boxHeight: 7,
  padding: 16,
  color: '#4B5A70',
  font: { family: 'Inter Variable', size: 12 },
} as const;
const TOOLTIP = {
  intersect: false,
  backgroundColor: '#0F1B2D',
  padding: 10,
  cornerRadius: 8,
  titleFont: { family: 'Inter Variable', weight: 600 },
  bodyFont: { family: 'Inter Variable' },
} as const;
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

  // Part-to-whole charts render as doughnuts (cleaner than a full pie, room for the legend).
  protected readonly type = computed<ChartType>(() => (this.kind() === 'pie' ? 'doughnut' : 'bar'));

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
      borderRadius: isPie ? 4 : 6,
      borderWidth: isPie ? 3 : 0,
      borderColor: '#fff',
      maxBarThickness: 28,
      ...(isPie ? { cutout: '64%', spacing: 2 } : {}),
    }));
    return {
      type: this.type(),
      data: { labels: d.labels.map(displayLabel), datasets },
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
          labels: LEGEND_LABELS,
        },
        tooltip: TOOLTIP,
      },
      scales: isPie
        ? {}
        : {
            x: { stacked, grid: { display: false }, border: { display: false }, ticks: TICKS },
            y: {
              stacked,
              grid,
              border: { display: false },
              beginAtZero: true,
              ticks: { ...TICKS, precision: 0 },
            },
          },
    };
  }
}

/** ISO day labels (YYYY-MM-DD) shown as dd-MM to match the app's date format (01 §10). */
function displayLabel(label: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  return m ? `${m[3]}-${m[2]}` : label;
}
