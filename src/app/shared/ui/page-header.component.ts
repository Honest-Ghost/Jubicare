/** Page title + count pill + chevron breadcrumb + action slot (05 §3, redesigned). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon } from '@lucide/angular';

export interface Crumb {
  readonly label: string;
  readonly link?: string;
}

@Component({
  selector: 'app-page-header',
  imports: [RouterLink, LucideDynamicIcon],
  styles: `
    .count {
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--brand-50);
      color: var(--brand-700);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div class="min-w-0">
        @if (crumbs().length) {
          <nav aria-label="Breadcrumb" class="mb-1.5 text-[13px] text-ink-400">
            <ol class="flex flex-wrap items-center gap-1.5">
              @for (c of crumbs(); track c.label) {
                <li class="flex items-center gap-1.5">
                  @if (c.link) {
                    <a [routerLink]="c.link" class="hover:text-ink-900">{{ c.label }}</a>
                  } @else {
                    <span aria-current="page" class="text-ink-600">{{ c.label }}</span>
                  }
                  @if (!$last) {
                    <svg [lucideIcon]="chevron" [size]="14" aria-hidden="true"></svg>
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <h1 class="flex items-center gap-2.5 text-[24px] font-semibold tracking-tight text-ink-900">
          {{ title() }}
          @if (total() !== undefined) {
            <span class="count" [attr.aria-label]="'Total ' + total()">{{
              total()?.toLocaleString('en-IN')
            }}</span>
          }
        </h1>
      </div>
      <div class="flex flex-wrap items-center gap-2"><ng-content /></div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  protected readonly chevron = LucideChevronRight;
  readonly total = input<number>();
  readonly crumbs = input<readonly Crumb[]>([]);
}
