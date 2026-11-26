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
    <div class="card flex items-center gap-3 p-4">
      <span
        class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600"
        ><svg [lucideIcon]="icon()" [size]="22"></svg
      ></span>
      <div class="min-w-0">
        @if (value() === null) {
          <app-skeleton [rows]="1" [height]="24" class="w-14" />
        } @else {
          <p class="text-2xl font-semibold leading-tight text-ink-900">{{ value() }}</p>
        }
        <p class="truncate text-xs font-medium uppercase tracking-wide text-ink-600">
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
    <a [routerLink]="link()" [queryParams]="queryParams()" class="tile" [class.tall]="tall()">
      <span class="well"><svg [lucideIcon]="icon()" [size]="30"></svg></span>
      <span class="min-w-0 flex-1">
        @if (value() !== undefined) {
          <span class="num" [attr.aria-busy]="value() === null">{{ value() ?? '…' }}</span>
        }
        <span class="lbl">{{ label() }}</span>
      </span>
      <svg [lucideIcon]="chevron" [size]="20" class="text-ink-400"></svg>
    </a>
  `,
  styles: `
    .tile {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 88px;
      padding: 12px 14px;
      border-radius: var(--radius-card);
      background: var(--tile-bg);
      border: 1px solid #dbeefa;
      color: var(--text-900);
      text-decoration: none;
      transition:
        transform var(--motion-fast) var(--ease),
        box-shadow var(--motion-fast) var(--ease);
    }
    .tile:hover {
      box-shadow: var(--elevation-card);
      transform: translateY(-1px);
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
      width: 64px;
      height: 64px;
      flex-shrink: 0;
      border-radius: 50%;
      background: #fff;
      color: var(--brand-600);
      box-shadow: 0 2px 8px rgba(11, 79, 158, 0.12);
    }
    .num {
      display: block;
      font-size: 28px;
      font-weight: 600;
      line-height: 1.1;
      color: var(--brand-700);
    }
    .lbl {
      display: block;
      font-size: 16px;
      font-weight: 500;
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
}
