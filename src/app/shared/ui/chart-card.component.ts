/** Chart card (05 §4): title, `N=` badge, skeleton, empty, error + retry; chart projected inside. */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ApiError } from '@core/api/api-error';
import type { LoadStatus } from '../data/loadable';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent } from './states.component';

@Component({
  selector: 'app-chart-card',
  imports: [SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card flex h-full flex-col p-4" [attr.aria-label]="title()">
      <header class="mb-3 flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-ink-900">{{ title() }}</h2>
        @if (total() !== null) {
          <span class="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700"
            >N={{ total() }}</span
          >
        }
      </header>
      <div class="relative min-h-[220px] flex-1">
        @switch (status()) {
          @case ('error') {
            <app-error-state [message]="error()?.message ?? ''" (retry)="retry.emit()" />
          }
          @case ('success') {
            @if (isEmpty()) {
              <app-empty-state title="No data for this period" />
            } @else {
              <ng-content />
            }
          }
          @default {
            <app-skeleton [rows]="5" [height]="28" />
          }
        }
      </div>
    </section>
  `,
})
export class ChartCardComponent {
  readonly title = input.required<string>();
  readonly total = input<number | null>(null);
  readonly status = input<LoadStatus>('loading');
  readonly error = input<ApiError | null>(null);
  readonly isEmpty = input(false);
  readonly retry = output<void>();
}
