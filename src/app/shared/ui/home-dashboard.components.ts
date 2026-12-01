/**
 * Old-app home layout for field roles: three counters (e.g. In queue / Done today / Past 7 days)
 * and a short live queue ("Showing 5 of 110 · View all"). Tap targets are whole rows/cards, no
 * hover-only affordances, so they behave the same in the browser and the Capacitor APK.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon } from '@lucide/angular';
import { SkeletonComponent } from './states.component';
import { StatusBadgeComponent, type BadgeTone } from './status-badge.component';

export interface HomeCounter {
  readonly label: string;
  readonly value: number | null;
  /** Colour of the number: brand (blue), accent (cyan), success (green). */
  readonly tone?: 'brand' | 'accent' | 'success';
  readonly link?: string;
  readonly queryParams?: Record<string, string>;
}

export interface HomeQueueRow {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly status: string;
  readonly statusLabel?: string;
  readonly tone?: BadgeTone;
  readonly link: string;
  readonly queryParams?: Record<string, string>;
}

@Component({
  selector: 'app-home-counters',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-3 gap-2 sm:gap-3" role="list">
      @for (c of counters(); track c.label) {
        @if (c.link) {
          <a
            role="listitem"
            class="counter"
            [routerLink]="c.link"
            [queryParams]="c.queryParams"
            [attr.data-tone]="c.tone ?? 'brand'"
          >
            <span class="num" [attr.aria-busy]="c.value === null">{{ c.value ?? '…' }}</span>
            <span class="lbl">{{ c.label }}</span>
          </a>
        } @else {
          <div role="listitem" class="counter" [attr.data-tone]="c.tone ?? 'brand'">
            <span class="num" [attr.aria-busy]="c.value === null">{{ c.value ?? '…' }}</span>
            <span class="lbl">{{ c.label }}</span>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .counter {
      display: flex;
      min-height: 92px;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 12px 6px;
      border: 1px solid var(--border);
      border-radius: var(--radius-card);
      background: var(--surface-0);
      text-align: center;
      text-decoration: none;
      box-shadow: var(--shadow-sm, 0 1px 2px rgb(16 24 40 / 0.05));
      transition: box-shadow var(--motion-fast) var(--ease);
    }
    a.counter:focus-visible {
      outline: 2px solid var(--brand-600);
      outline-offset: 2px;
    }
    a.counter:active {
      transform: scale(0.99);
    }
    @media (hover: hover) {
      a.counter:hover {
        box-shadow: var(--shadow-md, 0 4px 12px rgb(16 24 40 / 0.08));
      }
    }
    .num {
      font-size: clamp(22px, 6vw, 30px);
      font-weight: 800;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
      color: var(--brand-700);
    }
    [data-tone='accent'] .num {
      color: #0891b2;
    }
    [data-tone='success'] .num {
      color: #16a34a;
    }
    .lbl {
      font-size: clamp(10px, 2.6vw, 12px);
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--text-600);
    }
  `,
})
export class HomeCountersComponent {
  readonly counters = input.required<readonly HomeCounter[]>();
}

@Component({
  selector: 'app-home-queue',
  imports: [RouterLink, LucideDynamicIcon, SkeletonComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card overflow-hidden" [attr.aria-label]="title()">
      <header class="flex items-center gap-2 border-b border-line px-4 py-3">
        <span class="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true"></span>
        <h2 class="flex-1 text-[15px] font-semibold text-ink-900">{{ title() }}</h2>
        @if (viewAllLink()) {
          <a
            class="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-600"
            [routerLink]="viewAllLink()"
            [queryParams]="viewAllQuery()"
            >View all<svg [lucideIcon]="chevron" [size]="16"></svg
          ></a>
        }
      </header>
      @if (rows() === null) {
        <div class="p-4"><app-skeleton [rows]="4" [height]="44" /></div>
      } @else if (rows()!.length === 0) {
        <p class="px-4 py-8 text-center text-sm text-ink-600">{{ emptyText() }}</p>
      } @else {
        <ul class="divide-y divide-line">
          @for (r of rows(); track r.id) {
            <li>
              <a
                class="flex min-h-[64px] items-center gap-3 px-4 py-2.5 active:bg-brand-50"
                [routerLink]="r.link"
                [queryParams]="r.queryParams"
              >
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-semibold text-ink-900">{{ r.title }}</span>
                  <span class="block truncate text-sm text-ink-600">{{ r.subtitle }}</span>
                </span>
                <app-status-badge [status]="r.status" [label]="r.statusLabel" [tone]="r.tone" />
              </a>
            </li>
          }
        </ul>
        @if (total() !== null && total()! > rows()!.length) {
          <p class="border-t border-line px-4 py-2.5 text-xs text-ink-600">
            Showing {{ rows()!.length }} of {{ total() }}
          </p>
        }
      }
    </section>
  `,
})
export class HomeQueueComponent {
  protected readonly chevron = LucideChevronRight;
  readonly title = input.required<string>();
  /** null = loading. */
  readonly rows = input<readonly HomeQueueRow[] | null>(null);
  readonly total = input<number | null>(null);
  readonly emptyText = input('Nothing here right now');
  readonly viewAllLink = input<string>();
  readonly viewAllQuery = input<Record<string, string>>();
}
