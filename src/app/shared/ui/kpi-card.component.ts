/**
 * Hero KPI card: label, big value, change vs previous period and an optional sparkline.
 * The sparkline is a plain SVG path (no chart library) so it stays cheap to render.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  LucideDynamicIcon,
  LucideMinus,
  LucideTrendingDown,
  LucideTrendingUp,
  type LucideIcon,
} from '@lucide/angular';

export type KpiTone = 'brand' | 'teal' | 'amber' | 'rose';

@Component({
  selector: 'app-kpi-card',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: `
    .kpi {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: 100%;
      padding: 18px 18px 16px;
      overflow: hidden;
    }
    .ico {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 10px;
    }
    .tone-brand .ico {
      background: #eaf2fb;
      color: #0b4f9e;
    }
    .tone-teal .ico {
      background: #e6f7f4;
      color: #0f766e;
    }
    .tone-amber .ico {
      background: #fef4e2;
      color: #b45309;
    }
    .tone-rose .ico {
      background: #fdecf1;
      color: #be185d;
    }
    .tone-brand .spark {
      color: #0b4f9e;
    }
    .tone-teal .spark {
      color: #0f766e;
    }
    .tone-amber .spark {
      color: #b45309;
    }
    .tone-rose .spark {
      color: #be185d;
    }
    .value {
      font-size: clamp(24px, 6vw, 30px);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1;
      color: var(--text-900);
      font-variant-numeric: tabular-nums;
    }
    .delta {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .up {
      background: #e7f6ec;
      color: #15803d;
    }
    .down {
      background: #fdecec;
      color: #b91c1c;
    }
    .flat {
      background: var(--surface-50);
      color: var(--text-600);
    }
    @media (max-width: 639px) {
      .kpi {
        padding: 14px;
        gap: 10px;
      }
      .spark {
        display: none;
      }
    }
    .spark {
      position: absolute;
      right: 16px;
      bottom: 16px;
      width: 96px;
      height: 32px;
    }
  `,
  template: `
    <article class="card kpi" [class]="'tone-' + tone()" [attr.aria-label]="label()">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[13px] font-medium text-ink-600">{{ label() }}</span>
        <span class="ico"><svg [lucideIcon]="icon()" [size]="18"></svg></span>
      </div>
      <div class="value" [attr.aria-busy]="value() === null">{{ display() }}</div>
      <div class="flex min-h-[22px] items-center gap-2 text-xs text-ink-400">
        @if (delta() !== null) {
          <span class="delta" [class]="deltaClass()">
            <svg [lucideIcon]="deltaIcon()" [size]="13"></svg>{{ deltaText() }}
          </span>
          <span class="hidden sm:inline">vs previous period</span>
        } @else if (caption()) {
          <span>{{ caption() }}</span>
        }
      </div>
      @if (sparkPath(); as d) {
        <svg class="spark" viewBox="0 0 96 32" preserveAspectRatio="none" aria-hidden="true">
          <path [attr.d]="d.area" fill="currentColor" opacity="0.08" />
          <path
            [attr.d]="d.line"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </svg>
      }
    </article>
  `,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly icon = input.required<LucideIcon>();
  readonly value = input<number | null>(null);
  /** Percent change vs the previous period; null hides the chip. */
  readonly delta = input<number | null>(null);
  readonly caption = input('');
  readonly tone = input<KpiTone>('brand');
  readonly spark = input<readonly number[]>([]);

  protected readonly display = computed(() => {
    const v = this.value();
    return v === null ? '—' : v.toLocaleString('en-IN');
  });
  protected readonly deltaClass = computed(() => {
    const d = this.delta() ?? 0;
    return d > 0 ? 'delta up' : d < 0 ? 'delta down' : 'delta flat';
  });
  protected readonly deltaIcon = computed(() => {
    const d = this.delta() ?? 0;
    return d > 0 ? LucideTrendingUp : d < 0 ? LucideTrendingDown : LucideMinus;
  });
  protected readonly deltaText = computed(() => {
    const d = this.delta() ?? 0;
    return `${d > 0 ? '+' : ''}${d}%`;
  });
  protected readonly sparkPath = computed(() => {
    const s = this.spark();
    if (s.length < 2 || s.every((n) => n === 0)) return null;
    const max = Math.max(...s);
    const min = Math.min(...s);
    const span = max - min || 1;
    const pts = s.map((n, i): [number, number] => [
      (i / (s.length - 1)) * 96,
      30 - ((n - min) / span) * 26,
    ]);
    const line = pts
      .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' ');
    return { line, area: `${line} L96 32 L0 32 Z` };
  });
}
