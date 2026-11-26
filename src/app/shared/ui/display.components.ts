/** Small display atoms: gender avatar, date chip, online dot, section panel (05 §4). */
import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { LucideChevronDown, LucideDynamicIcon, LucideUser, LucideUserRound } from '@lucide/angular';
import type { Gender } from '@contracts';
import { relativeDayLabel } from '@core/util/date';

@Component({
  selector: 'app-gender-avatar',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="av"
    [attr.data-g]="gender()"
    [style.width.px]="size()"
    [style.height.px]="size()"
    aria-hidden="true"
    ><svg [lucideIcon]="icon()" [size]="size() / 2"></svg
  ></span>`,
  styles: `
    .av {
      display: grid;
      place-items: center;
      border-radius: 50%;
      flex-shrink: 0;
    }
    [data-g='MALE'] {
      background: #e1f5fd;
      color: #0277a8;
    }
    [data-g='FEMALE'] {
      background: #ffe6ee;
      color: #b4235a;
    }
    [data-g='OTHER'] {
      background: #eef2f7;
      color: var(--text-600);
    }
  `,
})
export class GenderAvatarComponent {
  readonly gender = input<Gender>('OTHER');
  readonly size = input(48);
  protected readonly icon = computed(() =>
    this.gender() === 'FEMALE' ? LucideUserRound : LucideUser,
  );
}

@Component({
  selector: 'app-date-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-semibold text-brand-700"
    >{{ label() }}</span
  >`,
})
export class DateChipComponent {
  readonly date = input<string | null>(null);
  protected readonly label = computed(() => relativeDayLabel(this.date()));
}

@Component({
  selector: 'app-online-status-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-flex items-center gap-1.5 text-sm font-medium" role="status"
    ><span class="h-2.5 w-2.5 rounded-full" [class]="online() ? 'bg-success' : 'bg-warning'"></span
    >{{ online() ? 'Online' : 'Offline' }}</span
  >`,
})
export class OnlineStatusDotComponent {
  readonly online = input(true);
}

/** Collapsible section card; `toggle` mode = "Advance Details" / "For Test Click Here" (05 §3). */
@Component({
  selector: 'app-section-panel',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card overflow-hidden">
      @if (collapsible()) {
        <button
          type="button"
          class="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="panelId"
          (click)="open.set(!open())"
        >
          <span class="flex items-center gap-2 text-[15px] font-semibold text-brand-700">
            @if (dot()) {
              <span class="h-2.5 w-2.5 rounded-full bg-warning"></span>
            }
            {{ title() }}</span
          >
          <svg
            [lucideIcon]="chevron"
            [size]="20"
            class="transition-transform"
            [class.rotate-180]="open()"
          ></svg>
        </button>
      } @else {
        <h2 class="flex items-center gap-2 px-4 pt-3 text-[15px] font-semibold text-brand-700">
          @if (dot()) {
            <span class="h-2.5 w-2.5 rounded-full bg-warning"></span>
          }
          {{ title() }}
        </h2>
      }
      <div [id]="panelId" class="px-4 pb-4 pt-2" [hidden]="collapsible() && !open()">
        <ng-content />
      </div>
    </section>
  `,
})
export class SectionPanelComponent {
  private static nextId = 0;
  protected readonly panelId = `section-${SectionPanelComponent.nextId++}`;
  protected readonly chevron = LucideChevronDown;
  readonly title = input.required<string>();
  readonly collapsible = input(false);
  readonly open = model(false);
  /** Amber status dot ("To be Filled by Doctor"). */
  readonly dot = input(false);
}
