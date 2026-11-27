/** Mobile list row (05 §3 search list): 48 px gender avatar, name, meta line, trailing slot. */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { Gender } from '@contracts';
import { GenderAvatarComponent } from '@shared/ui/display.components';

@Component({
  selector: 'app-person-row',
  imports: [GenderAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="row card"
      (click)="selected.emit()"
      [attr.aria-label]="name() + (meta() ? ', ' + meta() : '')"
    >
      <app-gender-avatar [gender]="gender()" [size]="48" />
      <span class="min-w-0 flex-1 text-left">
        <span class="block truncate text-[15px] font-semibold text-ink-900">{{ name() }}</span>
        @if (meta()) {
          <span class="block truncate text-sm text-ink-600">{{ meta() }}</span>
        }
        @if (sub()) {
          <span class="block truncate text-xs text-ink-400">{{ sub() }}</span>
        }
      </span>
      <span class="flex shrink-0 flex-col items-end gap-1 text-xs"><ng-content /></span>
    </button>
  `,
  styles: `
    .row {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 12px;
      min-height: 64px;
      padding: 10px 12px;
      cursor: pointer;
      font: inherit;
      text-align: left;
    }
    .row:hover {
      background: #f8fbff;
    }
  `,
})
export class PersonRowComponent {
  readonly name = input.required<string>();
  readonly gender = input<Gender>('OTHER');
  readonly meta = input<string>('');
  readonly sub = input<string>('');
  readonly selected = output<void>();
}
