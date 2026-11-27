/** KPI tile (AD-01) and field-role home tile (CO-01/DR-01/PH-01, 05 §3). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon, type LucideIcon } from '@lucide/angular';
import { SkeletonComponent } from './states.component';

@Component({
  selector: 'app-stat-tile',
  imports: [LucideDynamicIcon, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card flex h-full items-center gap-3 px-3 py-3">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"
        ><svg [lucideIcon]="icon()" [size]="20"></svg
      ></span>
      <div class="min-w-0">
        @if (value() === null) {
          <app-skeleton [rows]="1" [height]="24" class="w-14" />
        } @else {
          <p class="text-xl font-bold leading-tight text-ink-900 tabular-nums">{{ value() }}</p>
        }
        <p class="truncate text-xs font-medium text-ink-600" [title]="label()">
          {{ label() }}
        </p>
      </div>
    </div>
  `,
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input<number | string | null>(null);
  readonly icon = input.required<LucideIcon>();
}

@Component({
  selector: 'app-home-tile',
  imports: [RouterLink, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="link()"
      [queryParams]="queryParams()"
      class="tile"
      [class.tall]="tall()"
      [class.compact]="compact()"
    >
      <span class="well"><svg [lucideIcon]="icon()" [size]="24"></svg></span>
      <span class="min-w-0 flex-1">
        @let v = value();
        @if (typeof v === 'string') {
          <span class="pill" [class.done]="v === 'Done'">{{ v }}</span>
        } @else if (v !== undefined) {
          <span class="num" [attr.aria-busy]="v === null">{{ v ?? '…' }}</span>
        }
        <span class="lbl">{{ label() }}</span>
      </span>
      <svg [lucideIcon]="chevron" [size]="20" class="chev text-ink-400"></svg>
    </a>
  `,
  styles: `
    .tile {
      display: flex;
      align-items: center;
      gap: 14px;
      height: 100%;
      min-height: 76px;
      padding: 12px 14px;
      border-radius: var(--radius-card);
      background: var(--surface-0);
      border: 1px solid var(--border);
      box-shadow: 0 1px 2px rgb(15 27 45 / 0.04);
      color: var(--text-900);
      text-decoration: none;
      transition:
        transform var(--motion-fast) var(--ease),
        box-shadow var(--motion-fast) var(--ease);
    }
    .tile:hover {
      border-color: var(--border-strong);
      box-shadow: 0 6px 16px rgb(15 27 45 / 0.07);
      transform: translateY(-1px);
    }
    .tile:focus-visible {
      outline: 2px solid var(--brand-600);
      outline-offset: 2px;
    }
    /* Compact: icon above label, for secondary tools in a 2-column grid. */
    .tile.compact {
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
      min-height: 0;
      padding: 14px;
    }
    .tile.compact .well {
      width: 40px;
      height: 40px;
    }
    .tile.compact .chev {
      display: none;
    }
    .tile.tall {
      min-height: 140px;
      flex-direction: column;
      justify-content: center;
      text-align: center;
    }
    .well {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      flex-shrink: 0;
      border-radius: 12px;
      background: var(--brand-50);
      color: var(--brand-600);
    }
    .num {
      display: block;
      font-size: 22px;
      font-weight: 700;
      line-height: 1.15;
      color: var(--brand-700);
      font-variant-numeric: tabular-nums;
    }
    .pill {
      display: inline-block;
      margin-bottom: 2px;
      padding: 1px 8px;
      border-radius: 999px;
      background: #fef3c7;
      color: #92400e;
      font-size: 12px;
      font-weight: 600;
    }
    .pill.done {
      background: #dcfce7;
      color: #166534;
    }
    .lbl {
      display: block;
      font-size: 14px;
      font-weight: 500;
      line-height: 1.3;
    }
  `,
})
export class HomeTileComponent {
  protected readonly chevron = LucideChevronRight;
  readonly label = input.required<string>();
  readonly icon = input.required<LucideIcon>();
  readonly link = input.required<string>();
  readonly queryParams = input<Record<string, string> | null>(null);
  /** Number, text ("Pending"/"Done"), null while loading, or undefined to hide. */
  readonly value = input<number | string | null | undefined>(undefined);
  readonly tall = input(false);
  readonly compact = input(false);
}
