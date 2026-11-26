/** `{Title} ( Total : N )` + breadcrumb + action slot (05 §3 data-table page). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Crumb {
  readonly label: string;
  readonly link?: string;
}

@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div class="min-w-0">
        @if (crumbs().length) {
          <nav aria-label="Breadcrumb" class="mb-1 text-xs text-ink-600">
            <ol class="flex flex-wrap items-center gap-1">
              @for (c of crumbs(); track c.label) {
                <li class="flex items-center gap-1">
                  @if (c.link) {
                    <a [routerLink]="c.link" class="hover:text-brand-600 hover:underline">{{
                      c.label
                    }}</a>
                  } @else {
                    <span aria-current="page">{{ c.label }}</span>
                  }
                  @if (!$last) {
                    <span aria-hidden="true">/</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <h1 class="text-xl font-semibold text-ink-900 sm:text-[22px]">
          {{ title() }}
          @if (total() !== undefined) {
            <span class="font-normal text-ink-600">( Total : {{ total() }} )</span>
          }
        </h1>
      </div>
      <div class="flex flex-wrap items-center gap-2"><ng-content /></div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly total = input<number>();
  readonly crumbs = input<readonly Crumb[]>([]);
}
