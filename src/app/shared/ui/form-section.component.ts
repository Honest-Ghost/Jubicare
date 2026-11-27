/**
 * Form section (UI kit): heading + helper text on the left, fields on the right (≥ 1024 px);
 * stacked on smaller screens. Sections are separated by hairlines inside one card.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-form-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: `
    :host + :host {
      border-top: 1px solid var(--border);
    }
    .section {
      display: grid;
      gap: 16px;
      padding: 24px;
      @media (min-width: 1024px) {
        grid-template-columns: 280px minmax(0, 1fr);
        gap: 40px;
        padding: 28px 32px;
      }
    }
  `,
  template: `
    <section class="section" [attr.aria-labelledby]="id">
      <div>
        <h2 [id]="id" class="text-[15px] font-semibold text-ink-900">{{ title() }}</h2>
        @if (description()) {
          <p class="mt-1 text-[13px] leading-5 text-ink-400">{{ description() }}</p>
        }
      </div>
      <div class="min-w-0"><ng-content /></div>
    </section>
  `,
})
export class FormSectionComponent {
  private static seq = 0;
  protected readonly id = `form-section-${++FormSectionComponent.seq}`;
  readonly title = input.required<string>();
  readonly description = input('');
}
