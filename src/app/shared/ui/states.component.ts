/** Empty, error and skeleton states — mandatory on every data view (01 §10, 05 §4.1). */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  LucideDynamicIcon,
  LucideInbox,
  LucideTriangleAlert,
  type LucideIcon,
} from '@lucide/angular';

@Component({
  selector: 'app-empty-state',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center gap-2 px-4 py-10 text-center" role="status">
      <span class="grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600"
        ><svg [lucideIcon]="icon()" [size]="26"></svg
      ></span>
      <p class="text-base font-semibold text-ink-900">{{ title() }}</p>
      @if (hint()) {
        <p class="max-w-sm text-sm text-ink-600">{{ hint() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input('No data found!');
  readonly hint = input<string>();
  readonly icon = input<LucideIcon>(LucideInbox);
}

@Component({
  selector: 'app-error-state',
  imports: [MatButtonModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center gap-2 px-4 py-10 text-center" role="alert">
      <span class="grid h-14 w-14 place-items-center rounded-full bg-red-50 text-danger"
        ><svg [lucideIcon]="alertIcon" [size]="26"></svg
      ></span>
      <p class="text-base font-semibold text-ink-900">{{ title() }}</p>
      <p class="max-w-sm text-sm text-ink-600">{{ message() }}</p>
      <button mat-flat-button type="button" (click)="retry.emit()">Retry</button>
    </div>
  `,
})
export class ErrorStateComponent {
  protected readonly alertIcon = LucideTriangleAlert;
  readonly title = input("Couldn't load this");
  /** Always a friendly message (ApiError.message) — never raw server text. */
  readonly message = input('Something went wrong. Please try again.');
  readonly retry = output<void>();
}

@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (row of rowsArray(); track $index) {
    <div
      class="sk"
      [style.height.px]="height()"
      [style.width]="$last && rows() > 1 ? '70%' : '100%'"
    ></div>
  }`,
  styles: `
    :host {
      display: grid;
      gap: 10px;
    }
    .sk {
      border-radius: 8px;
      background: linear-gradient(90deg, #edf1f7 25%, #f6f8fb 37%, #edf1f7 63%);
      background-size: 400% 100%;
      animation: sh 1.4s ease infinite;
    }
    @keyframes sh {
      0% {
        background-position: 100% 50%;
      }
      100% {
        background-position: 0 50%;
      }
    }
  `,
  host: { 'aria-busy': 'true', 'aria-label': 'Loading' },
})
export class SkeletonComponent {
  readonly rows = input(3);
  readonly height = input(16);
  protected rowsArray(): number[] {
    return Array.from({ length: this.rows() }, (_, i) => i);
  }
}
